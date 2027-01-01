"""Abdest ve gusül adımlarının çizimleri → assets/images/abdest/*.webp (küçük resim) ve hareketli/*.webp (dönen animasyon)
(python3 scripts/abdest-art.py [ad…]; playwright ve Pillow gerekir). Her sahne 0–1 arası bir t alır; t=1, t=0 ile aynıdır: döngü eksiz döner.
Eller, kollar ve ayaklar kalın yuvarlak uçlu çizgilerden kurulur: önce koyu dış çizgi, üstüne ten rengi."""
import io, math, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

SK, SK2, LN, HR, SH, SH2 = '#F4BC91', '#E39F72', '#2A2830', '#26242C', '#FFFFFF', '#D6E2EC'
WT, WT2, MT = '#8FD4F7', '#4FAEE3', '#C3CDD6'

def pts(p): return ' '.join(f'{x:.1f},{y:.1f}' for x, y in p)
def line(p, w, c): return f'<polyline points="{pts(p)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def limbs(ls, c=SK, o=5):
    s = ''.join(line(p, w + o, LN) for p, w in ls) + ''.join(line(p, w, c) for p, w in ls)
    # Kalın parçalarda yumuşak ışık: kol ve bacak yuvarlak görünür
    hi = '#FFD9B8' if c == SK else '#FFFFFF' if c == SH else '#D2C0A2'
    return s + ''.join(f'<g transform="translate({-w*.17:.1f} {-w*.14:.1f})" opacity=".55">{line(p, w * .2, hi)}</g>' for p, w in ls if w >= 30)
def T(s, x=0, y=0, r=0, k=1, fx=1): return f'<g transform="translate({x} {y}) rotate({r}) scale({k * fx} {k})">{s}</g>'
def thin(d, w=2.6, c=LN, op=1): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}"/>'

TAU = 2 * math.pi
def sw(t, k=1, ph=0): return math.sin(TAU * (k * t + ph))
def ease(t): return (1 - math.cos(TAU * t)) / 2

def falling(x, y, y2, n=3, spread=40, t=0, s=.8):
    """Damlayan su: n damla, farklı yerlerde, t ile aşağı düşer ve sonda söner"""
    out = ''
    for i in range(n):
        f = (t * (1 + i % 2) + i / n) % 1
        dx = spread * (((i * 37) % 11) / 5 - 1)
        out += f'<g opacity="{min(1, 6 * f, 5 * (1 - f)):.2f}">{drop(x + dx, y + (y2 - y) * f * f, s * (.8 + .1 * (i % 3)))}</g>'
    return out

def drop(x, y, s=1, c=WT):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0-11C5-3 8 1 8 5.500A8 8 0 0 1-8 5.500C-8 1-5-3 0-11Z" fill="{c}" stroke="{WT2}" stroke-width="1.800"/><path transform="translate({x} {y}) scale({s})" d="M-3.500 5a3.800 3.800 0 0 0 2.500 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'

def stream(x, y1, y2, w=20, t=0):
    wob = 1.6 * sw(t, 2)
    d = lambda dx, wd, op, k: f'<path d="M{x+dx} {y1+4}V{y2-4}" stroke="#fff" stroke-width="{wd}" stroke-linecap="round" stroke-dasharray="26 22" stroke-dashoffset="{-48*k*t:.1f}" opacity="{op}"/>'
    return (f'<path d="M{x-w/2} {y1}C{x-w/2-2+wob} {(y1+y2)/2} {x-w/2+2-wob} {(y1+y2)/2} {x-w/2-1} {y2}H{x+w/2+1}C{x+w/2-2+wob} {(y1+y2)/2} {x+w/2+2-wob} {(y1+y2)/2} {x+w/2} {y1}Z" fill="{WT}" stroke="{WT2}" stroke-width="2"/>'
            + d(-4, 3.2, .9, 3) + d(4, 2.6, .65, 4))
def splash(x, y, t=0, k=1):
    """Çarpan suyun sıçraması: yay çizen damlalar"""
    out = ''
    for i, (vx, vy, s, ph) in enumerate(((-52, 44, .75, 0), (50, 40, .8, .18), (-34, 58, .55, .4), (36, 60, .55, .58), (-62, 26, .6, .75), (60, 24, .6, .88))):
        f = (t * 2 + ph) % 1
        out += f'<g opacity="{min(1, 8 * f, 3 * (1 - f)):.2f}">{drop(x + vx * f * k, y - vy * f * 2 * (1 - f) * 1.6 + 46 * f * f, s)}</g>'
    return out
def pool(x, y, w, t=0):
    w = w * (1 + .03 * sw(t, 2))
    ring = (t * 2) % 1
    return f'<ellipse cx="{x}" cy="{y}" rx="{w*(.5+.55*ring):.1f}" ry="{w*.13*(.5+.55*ring):.1f}" fill="none" stroke="#fff" stroke-width="2.500" opacity="{.7*(1-ring):.2f}"/>' + f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{w*.13:.1f}" fill="{WT}" opacity=".75"/><ellipse cx="{x}" cy="{y}" rx="{w*.66:.1f}" ry="{w*.07:.1f}" fill="#fff" opacity=".45"/>'

def tap(x, y):
    """Musluk; ağzı (x, y)"""
    return (f'<path d="M{x+118} {y-62}H{x+18}A30 30 0 0 0 {x-13} {y-32}V{y-4}H{x+13}V{y-30}A7 7 0 0 1 {x+20} {y-36}H{x+118}Z" fill="{MT}" stroke="{LN}" stroke-width="3.500" stroke-linejoin="round"/>'
            f'<path d="M{x+110} {y-54}H{x+22}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>'
            f'<rect x="{x-17}" y="{y-9}" width="34" height="11" rx="4" fill="#9EABB6" stroke="{LN}" stroke-width="3"/>'
            f'<rect x="{x+56}" y="{y-86}" width="12" height="26" fill="#9EABB6" stroke="{LN}" stroke-width="3"/><rect x="{x+38}" y="{y-99}" width="48" height="15" rx="7.500" fill="{MT}" stroke="{LN}" stroke-width="3.500"/>'
            f'<rect x="{x+112}" y="{y-74}" width="16" height="50" rx="5" fill="#9EABB6" stroke="{LN}" stroke-width="3.500"/>')

def hand(kind='open', lines=True):
    """Bilek (0, 0), parmaklar yukarı (−y); başparmak sağda."""
    if kind == 'open': f = [([(-12, -26), (-15, -58)], 9.5), ([(-4, -28), (-5, -66)], 9.5), ([(5, -28), (6, -64)], 9.5), ([(13, -26), (16, -54)], 9)]
    else: f = [([(-9, -26), (-9, -56)], 10), ([(-1, -28), (0, -63)], 10), ([(8, -28), (8, -58)], 10)]
    th = [([(12, -10), (26, -26), (29, -36)], 10)]
    palm = [([(-5, -14), (5, -14)], 27), ([(0, 0), (0, -10)], 23)]
    s = limbs(palm + f + th)
    if lines and kind != 'open': s += thin('M-4.500-30V-54M4-30V-56', 2, LN, .55)
    if lines and kind == 'open': s += thin('M-8-12Q2-20 12-15', 2, SK2)
    return s

def point():
    """İşaret parmağı uzanmış el"""
    s = limbs([([(-5, -14), (6, -14)], 27), ([(0, 0), (0, -10)], 23), ([(8, -24), (10, -62)], 10), ([(-10, -24), (-10, -32)], 11), ([(-1, -26), (-1, -34)], 11), ([(-14, -8), (-22, -20)], 10)])
    return s + thin('M-6-24V-34M3-26V-34', 2, LN, .55)

def cup():
    """Yandan avuç: içinde su"""
    return (limbs([([(-46, 30), (-26, 14)], 23), ([(-24, 12), (4, 14)], 22), ([(2, 14), (30, 4), (40, -8)], 13)])
            + f'<path d="M-20-2Q8 8 36-12Q30-20 8-13T-20-2Z" fill="{WT}" stroke="{WT2}" stroke-width="2"/>' + thin('M-4-6Q8-4 20-11', 2.6, '#fff', .9)
            + limbs([([(-22, 6), (-10, -7)], 10)]))

def sleeve(p, w=34): return limbs([(p, w)], SH) + ''

def bust(eyes='open', mouth='smile', wet=False, hands=''):
    """Önden baş ve omuz. Yüz merkezi (240, 170)."""
    s = f'<path d="M96 420C98 344 132 312 196 300H284C348 312 382 344 384 420Z" fill="{SH}" stroke="{LN}" stroke-width="5"/><path d="M100 416C104 372 116 346 138 330Q126 372 128 416ZM380 416C376 372 364 346 342 330Q354 372 352 416Z" fill="{SH2}"/>'
    s += f'<path d="M206 262V306Q240 336 274 306V262Z" fill="{SK2}" stroke="{LN}" stroke-width="5" stroke-linejoin="round"/>' + thin('M196 301Q240 352 284 301', 4.5) + thin('M240 330V372', 3.6)
    for x, d in ((152, 1), (328, -1)):
        s += f'<ellipse cx="{x}" cy="182" rx="17" ry="24" fill="{SK}" stroke="{LN}" stroke-width="5"/>' + thin(f'M{x-5*d} 172Q{x+6*d} 178 {x-1*d} 192', 3, SK2)
    s += f'<path d="M154 160C154 100 190 78 240 78S326 100 326 160C326 232 290 280 240 280S154 232 154 160Z" fill="{SK}" stroke="{LN}" stroke-width="5"/>'
    s += f'<path d="M150 172C138 92 176 52 242 52S344 92 330 172C324 158 320 146 316 128C290 134 246 128 222 106C212 122 188 134 164 136C160 148 156 160 150 172Z" fill="{HR}" stroke="{LN}" stroke-width="4" stroke-linejoin="round"/>' + thin('M196 76Q226 62 262 68', 4, '#4B4858')
    for x in (203, 277):
        d = 1 if x < 240 else -1
        s += thin(f'M{x-17} {152 if d>0 else 148}Q{x} 139 {x+17} {148 if d>0 else 152}', 6.5)
        if eyes == 'open': s += f'<ellipse cx="{x}" cy="177" rx="13.500" ry="15.500" fill="#fff" stroke="{LN}" stroke-width="3"/><circle cx="{x}" cy="178" r="9.500" fill="{HR}"/><circle cx="{x+3}" cy="174" r="3.200" fill="#fff"/>'
        else: s += thin(f'M{x-14} 175Q{x} 188 {x+14} 175', 4.5)
    s += '<ellipse cx="190" cy="212" rx="15" ry="9" fill="#F09A7C" opacity=".35"/><ellipse cx="290" cy="212" rx="15" ry="9" fill="#F09A7C" opacity=".35"/>'
    s += thin('M234 207Q240 212 247 207', 4, '#B8693F')
    if mouth == 'smile': s += thin('M218 236Q240 249 262 236', 4.2, '#8E4630')
    elif mouth == 'puff': s += f'<ellipse cx="240" cy="238" rx="9" ry="6" fill="#B65A43" stroke="#8E4630" stroke-width="3"/><circle cx="184" cy="226" r="17" fill="#EE9F7E" opacity=".55"/><circle cx="296" cy="226" r="17" fill="#EE9F7E" opacity=".55"/>'
    else: s += thin('M224 239H256', 4.2, '#8E4630')
    if wet: s += drop(178, 212, .8) + drop(300, 206, .8) + drop(212, 262, .7) + drop(272, 258, .75)
    return s + hands

def arm(p, w=26, sl=None):
    """Sıvanmış kollu ön kol: kol ağzı p[0] tarafında"""
    s = limbs([(p, w)])
    if sl: s += limbs([(sl, w + 16)], SH)
    return s

def back():
    """Arkadan baş ve ense"""
    s = f'<path d="M96 420C98 344 132 312 196 300H284C348 312 382 344 384 420Z" fill="{SH}" stroke="{LN}" stroke-width="5"/>'
    s += f'<path d="M200 236V304Q240 322 280 304V236Z" fill="{SK}" stroke="{LN}" stroke-width="5"/>' + thin('M194 302Q240 326 286 302', 5)
    for x in (150, 330): s += f'<ellipse cx="{x}" cy="180" rx="16" ry="23" fill="{SK}" stroke="{LN}" stroke-width="5"/>'
    s += f'<path d="M152 168C146 96 182 54 240 54S334 96 328 168C326 214 312 244 288 252Q240 266 192 252C168 244 154 214 152 168Z" fill="{HR}" stroke="{LN}" stroke-width="5"/>' + thin('M190 88Q230 66 276 78', 4.5, '#4B4858') + thin('M206 250V238M224 254V240M242 256V241M260 254V240M276 250V238', 3, '#4B4858')
    return s

def basin(x, y, w):
    return (f'<path d="M{x-w} {y}H{x+w}C{x+w-8} {y+52} {x+w*.5:.0f} {y+70} {x} {y+70}S{x-w+8} {y+52} {x-w} {y}Z" fill="#F7FBFD" stroke="{LN}" stroke-width="5" stroke-linejoin="round"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{w*.11:.1f}" fill="#E4EEF4" stroke="{LN}" stroke-width="5"/><ellipse cx="{x}" cy="{y+3}" rx="{w*.8:.1f}" ry="{w*.065:.1f}" fill="{WT}"/>')

def scene_hands(t):
    k = 9 * sw(t, 2)
    s = basin(240, 352, 150) + pool(240, 355, 84, t) + tap(236, 110) + stream(236, 110, 232, t=t)
    a = arm([(70, 392), (188 + k, 272 + k * .4)], 42, [(40, 422), (92, 370)])
    b = arm([(410, 392), (292 + k, 272 - k * .4)], 42, [(440, 422), (388, 370)])
    s += a + T(hand('shut'), 186 + k, 274 + k * .4, 50 + k * .5, 1.62, 1) + b + T(hand('shut'), 294 + k, 274 - k * .4, -50 + k * .5, 1.62, -1)
    return s + splash(238, 208, t) + falling(238, 300, 348, 4, 34, t)

def scene_arm(t):
    k = 62 * sw(t)
    s = basin(214, 356, 168) + pool(196, 360, 96, t) + tap(170, 96) + stream(170, 96, 232, 22, t)
    s += arm([(132, 258), (330, 248)], 50, [(352, 248), (470, 246)]) + T(hand('open'), 136, 258, -88, 1.9, 1)
    # Yıkanan yer parlar
    s += f'<path d="M150 244L322 236" stroke="{WT}" stroke-width="12" stroke-linecap="round" opacity="{.35 + .2 * ease(t):.2f}"/>'
    # Diğer el bilekten dirseğe ovar
    s += arm([(300 + k * .5, 430), (268 + k, 340)], 42) + T(hand('shut', True), 268 + k, 346, -8 - k * .08, 1.62, 1)
    return s + splash(172, 222, t) + falling(200, 290, 350, 5, 60, t)

def scene_foot(t):
    k, g = 30 * sw(t), 8 * sw(t, 1, .25)
    s = pool(214, 384, 160, t) + tap(196, 96) + stream(196, 96, 300, 22, t)
    leg = limbs([([(352, 120), (344, 292)], 66)]) + limbs([([(352, 40), (351, 128)], 84)], '#B9A586')
    foot = (f'<path d="M312 250C300 282 262 290 210 300C170 308 126 316 122 340C120 358 140 366 170 366H342C370 366 382 346 380 318L377 250Z" fill="{SK}" stroke="{LN}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M314 246H375L377 268H308Z" fill="{SK}"/><path d="M168 322C220 306 282 300 316 276" fill="none" stroke="#FFD9B8" stroke-width="8" stroke-linecap="round" opacity=".6"/>')
    toes = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rr}" ry="{rr*.86:.1f}" fill="{SK}" stroke="{LN}" stroke-width="4.500"/><path d="M{x-rr*.45:.1f} {y-rr*.35:.1f}Q{x} {y-rr*.75:.1f} {x+rr*.4:.1f} {y-rr*.4:.1f}" fill="none" stroke="#FFD9B8" stroke-width="3" stroke-linecap="round"/>' for x, y, rr in ((186, 318, 13), (168, 324, 13.5), (150, 332, 14.5), (131, 345, 18)))
    s += leg + foot + toes + thin('M336 306Q350 296 356 312', 3.6, SK2)
    s += arm([(60 + k * .4, 200), (134 + k, 262 + g)], 38, [(16 + k * .3, 162), (52 + k * .4, 193)]) + T(hand('shut'), 130 + k, 258 + g, 134 - k * .15, 1.45, -1)
    return s + splash(200, 292, t) + falling(250, 320, 380, 5, 90, t)

def person(part, t=0):
    """Yüzsüz işaret figürü; suyun değdiği yer parlak."""
    e = ease((t * 2) % 1)
    B, H = '#5B8FB0', '#%02X%02X%02X' % tuple(round(a + (b - a) * e) for a, b in ((168, 205), (222, 240), (251, 255)))
    c = lambda k: H if k in part else B
    s = f'<path d="M322 36H258A18 18 0 0 0 240 54V66" fill="none" stroke="{LN}" stroke-width="17" stroke-linecap="round"/><path d="M322 36H258A18 18 0 0 0 240 54V66" fill="none" stroke="{MT}" stroke-width="10" stroke-linecap="round"/><path d="M196 88Q198 64 240 64T284 88Z" fill="{MT}" stroke="{LN}" stroke-width="4" stroke-linejoin="round"/>'
    s += pool(240, 398, 128, t)
    P = [('bas', '<circle cx="240" cy="152" r="31" {}/>'), ('sol', '<path d="M243 193H276Q306 194 309 224L317 296A12 12 0 0 1 293 300L284 244V292H243Z" {}/>'), ('sag', '<path d="M237 193H204Q174 194 171 224L163 296A12 12 0 0 0 187 300L196 244V292H237Z" {}/>'),
         ('govde', '<path d="M196 288H237V372H200Z" {}/>'), ('govde', '<path d="M243 288H284L280 372H243Z" {}/>'), ('ayak', '<path d="M199 368H237V386A8 8 0 0 1 229 394H186Q180 382 199 376Z" {}/>'), ('ayak', '<path d="M243 368H281V376Q300 382 294 394H251A8 8 0 0 1 243 386Z" {}/>')]
    for k, d in P: s += d.format(f'fill="{c(k)}" stroke="{WT2 if k in part else "#3E6D8B"}" stroke-width="3.500" stroke-linejoin="round"')
    # Su: başlıktan ilgili yere
    X = {'bas': [212, 226, 240, 254, 268], 'sag': [184, 198, 212, 224], 'sol': [256, 268, 282, 296], 'govde': [176, 196, 216, 264, 284, 304], 'ayak': []}
    xs = sorted({x for k in part for x in X[k]}); end = 118 if part == ['bas'] else 186
    for i, x in enumerate(xs):
        x0 = 240 + (x - 240) * .62
        s += f'<path d="M{x0:.0f} 94L{x} {end - (i % 2) * 10}" stroke="{WT2}" stroke-width="5" stroke-linecap="round" stroke-dasharray="15 11" stroke-dashoffset="{-26 * 4 * t:.1f}"/>'
    if part == ['bas']: s += falling(240, 168, 250, 6, 48, t)
    if part == ['sag']: s += falling(170, 200, 380, 6, 30, t, .9)
    if part == ['sol']: s += falling(310, 200, 380, 6, 30, t, .9)
    if 'govde' in part: s += falling(240, 180, 388, 10, 104, t, .9)
    if part == ['ayak']: s += falling(240, 300, 388, 6, 74, t, .9) + splash(240, 372, t, 1.3)
    return s

def scene_soap(t):
    s = basin(214, 356, 168) + pool(200, 360, 96, t) + tap(176, 96) + stream(176, 96, 244, 20, t)
    b = 4 * sw(t)
    s += f'<g transform="rotate({b*.5:.2f} 280 294) translate(0 {b:.1f})"><rect x="196" y="238" width="170" height="92" rx="34" fill="#9BE0C8" stroke="{LN}" stroke-width="5"/><rect x="222" y="260" width="118" height="48" rx="22" fill="none" stroke="#5FBFA0" stroke-width="4"/>' + thin('M216 260Q220 248 236 246', 6, '#fff', .9) + '</g>'
    B = [(186, 262, 27), (160, 300, 34), (208, 326, 30), (252, 340, 24), (128, 336, 20), (300, 346, 18)]
    B = [(x + 3 * sw(t, 1, i / 6), y + 3 * sw(t, 1, i / 5), q * (1 + .05 * sw(t, 2, i / 4)), 1) for i, (x, y, q) in enumerate(B)]
    for i, (x, q) in enumerate(((350, 15), (392, 10), (110, 13), (300, 9), (230, 11), (420, 12))):
        f = (t + i / 6) % 1
        B.append((x + 12 * sw(f, 2), 270 - 210 * f, q, min(1, 5 * f, 4 * (1 - f))))
    for x, y, q, o in B:
        s += f'<g opacity="{o:.2f}"><circle cx="{x:.1f}" cy="{y:.1f}" r="{q:.1f}" fill="#fff" fill-opacity=".86" stroke="{WT2}" stroke-width="2.500"/><path d="M{x-q*.5:.1f} {y-q*.2:.1f}A{q*.6:.1f} {q*.6:.1f} 0 0 1 {x:.1f} {y-q*.56:.1f}" fill="none" stroke="{WT2}" stroke-width="2.400" stroke-linecap="round" opacity=".7"/></g>'
    return s

def dua(t):
    k = 7 * sw(t)
    h = ''
    for fx, x in ((1, 176), (-1, 304)):
        h += T(arm([(0, 104), (6, 20)], 34, [(-6, 150), (-1, 96)]) + T(hand('open'), 6, 22, 0, 1.3, 1), x, 318 + k, 10 * fx + k * .2 * fx, 1, fx)
    glow = ''.join(f'<circle cx="{x}" cy="{y}" r="{3.4 * (.5 + ease((t + i / 6) % 1)):.1f}" fill="#FFF3C4" opacity="{.35 + .6 * ease((t + i / 6) % 1):.2f}"/>' for i, (x, y) in enumerate(((84, 92), (396, 110), (60, 220), (420, 236), (112, 40), (368, 46))))
    return glow + bust('closed', 'smile') + h

def sip(t, y, rot, a, face):
    """Avuçtaki su yüze kalkar, orada durur, iner"""
    up = ease(t) ** .6
    dy = 64 * (1 - up)
    full = up > .72
    return (bust(*(face if full else ('open' if face[0] == 'open' else 'closed', 'smile')), hands=T(T(cup(), 212, y, rot, 1.25) + arm(*a), -18 * (1 - up), dy))
            + (falling(262, y + 6, y + 110, 5, 26, t) if full else ''))

def scene_face(t):
    # Eller alından çeneye iner, sonra açılarak yeniden yukarı çıkar
    f = (t * 1.0) % 1
    y = -74 + 104 * ease(f / 1.3 if f < .65 else .5 + (f - .65) / .7)
    out = 16 * ease(f) if f < .65 else 16
    k = 0 if f < .65 else math.sin(math.pi * (f - .65) / .35) * 22
    return bust('closed', 'flat', False, two(lambda g, x: T(arm([(70, 408 - y * .3), (150 - k, 296 + y)], 34, [(44, 446), (82, 392 - y * .3)]) + T(hand('shut'), 148 - k, 296 + y, 14, 1.45, 1), x, 0, 0, 1, g))) + falling(240, 236, 330, 7, 62, t)

def scene_head(t):
    # El alından enseye doğru kayar
    a = -6 + 44 * ease(t)
    hx, hy = 240 + 142 * math.cos(math.radians(-156 + a)), 176 + 132 * math.sin(math.radians(-156 + a))
    return (bust('closed', 'smile', hands=limbs([([(82, 330), (58 + a * .3, 214 - a), (hx, hy)], 34)]) + limbs([([(86, 392), (82, 322)], 52)], SH) + T(hand('shut'), hx - 2, hy + 4, 58 + a * .9, 1.5, 1))
            + f'<path d="M172 104Q{200 + a} 66 {226 + a} 62" fill="none" stroke="{WT}" stroke-width="7" stroke-linecap="round" opacity="{.3 + .5 * ease(t):.2f}"/>' + falling(300, 70, 130, 2, 14, t, .6))

def scene_ear(t):
    k = 9 * sw(t, 2)
    return bust('open', 'smile', hands=two(lambda g, x: T(limbs([([(62, 372), (112, 262)], 32)]) + limbs([([(40, 424), (68, 362)], 50)], SH) + T(point(), 112, 262, 16 + k, 1.32, 1), x, 0, 0, 1, g)))

def scene_neck(t):
    k = 17 * sw(t)
    return back() + two(lambda g, x: T(limbs([([(52, 376), (112 + k, 300 - k * .3)], 32)]) + limbs([([(26, 420), (60, 368)], 50)], SH) + T(hand('shut'), 110 + k, 300 - k * .3, 62 - k * .3, 1.42, -1), x, 0, 0, 1, g))

def two(fn): return fn(1, 0) + fn(-1, 480)
SCENES = {
    'niyet': dua,
    'eller': scene_hands,
    'agiz': lambda t: sip(t, 262, 0, ([(96, 392), (150, 306)], 32, [(66, 440), (104, 380)]), ('open', 'puff')),
    'burun': lambda t: sip(t, 236, -4, ([(92, 376), (146, 284)], 32, [(62, 426), (100, 364)]), ('closed', 'flat')),
    'yuz': scene_face,
    'sagkol': scene_arm,
    'solkol': lambda t: T(scene_arm(t), 480, 0, 0, 1, -1),
    'bas': scene_head,
    'kulak': scene_ear,
    'boyun': scene_neck,
    'sagayak': scene_foot,
    'solayak': lambda t: T(scene_foot(t), 480, 0, 0, 1, -1),
    'temizlik': scene_soap,
    'gusul_bas': lambda t: person(['bas'], t), 'gusul_sag': lambda t: person(['sag'], t), 'gusul_sol': lambda t: person(['sol'], t), 'gusul_tum': lambda t: person(['bas', 'sag', 'sol', 'govde', 'ayak'], t), 'gusul_ayak': lambda t: person(['ayak'], t),
}
# Küçük resimde hareketin en anlaşılır anı
STILL = {'agiz': .5, 'burun': .5, 'yuz': .3, 'bas': .4}
FRAMES, MS = 30, 80

def svg(body):
    tiles = ''.join(f'<path d="M0 {y}H480" />' for y in range(30, 420, 60)) + ''.join(f'<path d="M{x} 0V420"/>' for x in range(30, 480, 60))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="420" viewBox="0 0 480 420"><defs><linearGradient id="z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3F4FB"/><stop offset="1" stop-color="#A4D3E8"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".7" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'
            f'<rect width="480" height="420" fill="url(#z)"/><g stroke="#fff" stroke-width="2.500" opacity=".38">{tiles}</g><circle cx="240" cy="196" r="205" fill="url(#g)"/>{body}</svg>')

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images', 'abdest'); os.makedirs(os.path.join(out, 'hareketli'), exist_ok=True)
    only = sys.argv[1:]
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport=dict(width=480, height=420), device_scale_factor=1.5)
        def shot(k, t):
            g.set_content(f'<body style="margin:0">{svg(SCENES[k](t))}</body>')
            return Image.open(io.BytesIO(g.screenshot())).convert('RGB')
        for k in SCENES:
            if only and k not in only: continue
            shot(k, STILL.get(k, .12)).save(os.path.join(out, f'{k}.webp'), quality=84, method=6)
            fr = [shot(k, i / FRAMES).resize((600, 525), Image.LANCZOS) for i in range(FRAMES)]
            fr[0].save(os.path.join(out, 'hareketli', f'{k}.webp'), save_all=True, append_images=fr[1:], duration=MS, loop=0, quality=62, method=4, minimize_size=True)
