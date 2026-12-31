"""Abdest ve gusül adımlarının çizimleri → assets/images/abdest/*.webp  (python3 scripts/abdest-art.py; playwright ve Pillow gerekir)
Eller, kollar ve ayaklar kalın yuvarlak uçlu çizgilerden kurulur: önce koyu dış çizgi, üstüne ten rengi."""
import io, math, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

SK, SK2, LN, HR, SH, SH2 = '#F4BC91', '#E39F72', '#2A2830', '#26242C', '#FFFFFF', '#D6E2EC'
WT, WT2, MT = '#8FD4F7', '#4FAEE3', '#C3CDD6'

def pts(p): return ' '.join(f'{x:.1f},{y:.1f}' for x, y in p)
def line(p, w, c): return f'<polyline points="{pts(p)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def limbs(ls, c=SK, o=5): return ''.join(line(p, w + o, LN) for p, w in ls) + ''.join(line(p, w, c) for p, w in ls)
def T(s, x=0, y=0, r=0, k=1, fx=1): return f'<g transform="translate({x} {y}) rotate({r}) scale({k * fx} {k})">{s}</g>'
def thin(d, w=2.6, c=LN, op=1): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}"/>'

def drop(x, y, s=1, c=WT):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0-11C5-3 8 1 8 5.500A8 8 0 0 1-8 5.500C-8 1-5-3 0-11Z" fill="{c}" stroke="{WT2}" stroke-width="1.800"/><path transform="translate({x} {y}) scale({s})" d="M-3.500 5a3.800 3.800 0 0 0 2.500 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'

def stream(x, y1, y2, w=20):
    return (f'<path d="M{x-w/2} {y1}C{x-w/2-2} {(y1+y2)/2} {x-w/2+2} {(y1+y2)/2} {x-w/2-1} {y2}H{x+w/2+1}C{x+w/2-2} {(y1+y2)/2} {x+w/2+2} {(y1+y2)/2} {x+w/2} {y1}Z" fill="{WT}" stroke="{WT2}" stroke-width="2"/>'
            + thin(f'M{x-3} {y1+8}V{y2-10}', 3, '#fff', .85) + thin(f'M{x+5} {y1+20}V{y2-24}', 2.4, '#fff', .6))
def splash(x, y): return ''.join(drop(x + a, y + b, s) for a, b, s in ((-46, 4, .8), (-30, -16, .6), (44, 2, .85), (30, -18, .6)))
def pool(x, y, w): return f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{w*.13:.1f}" fill="{WT}" opacity=".75"/><ellipse cx="{x}" cy="{y}" rx="{w*.66:.1f}" ry="{w*.07:.1f}" fill="#fff" opacity=".45"/>'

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

def scene_hands():
    s = tap(236, 118) + stream(236, 118, 236)
    a = arm([(70, 392), (188, 276)], 42, [(40, 422), (92, 370)])
    b = arm([(410, 392), (292, 276)], 42, [(440, 422), (388, 370)])
    s += pool(240, 372, 96) + a + T(hand('shut'), 186, 278, 50, 1.62, 1) + b + T(hand('shut'), 294, 278, -50, 1.62, -1)
    return s + splash(238, 210) + drop(214, 344) + drop(262, 352, .8)

def scene_arm():
    s = tap(170, 104) + stream(170, 104, 236, 22) + pool(196, 382, 110)
    s += arm([(132, 262), (330, 252)], 50, [(352, 252), (470, 250)]) + T(hand('open'), 136, 262, -88, 1.9, 1)
    # Diğer el dirseği ovar
    s += arm([(300, 430), (292, 344)], 42) + T(hand('shut', True), 292, 350, -8, 1.62, 1)
    return s + splash(172, 224) + drop(150, 330) + drop(204, 338, .85) + drop(232, 322, .7)

def scene_foot():
    s = tap(196, 96) + stream(196, 96, 304, 22) + pool(214, 384, 150)
    leg = limbs([([(352, 120), (344, 292)], 66)]) + limbs([([(352, 40), (351, 128)], 84)], '#B9A586')
    foot = (f'<path d="M312 250C300 282 262 290 210 300C170 308 126 316 122 340C120 358 140 366 170 366H342C370 366 382 346 380 318L377 250Z" fill="{SK}" stroke="{LN}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M314 246H375L377 268H308Z" fill="{SK}"/>')
    toes = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.86:.1f}" fill="{SK}" stroke="{LN}" stroke-width="4.500"/>' for x, y, r in ((186, 318, 13), (168, 324, 13.5), (150, 332, 14.5), (131, 345, 18)))
    s += leg + foot + toes + thin('M336 306Q350 296 356 312', 3.6, SK2)
    s += arm([(60, 210), (128, 268)], 38, [(16, 172), (52, 203)]) + T(hand('shut'), 124, 264, 134, 1.45, -1)
    return s + splash(200, 292) + drop(262, 258, .8) + drop(96, 346, .8)

def person(part):
    """Yüzsüz işaret figürü; suyun değdiği yer parlak."""
    B, H = '#5B8FB0', '#BDE9FF'
    c = lambda k: H if k in part else B
    s = f'<path d="M322 36H258A18 18 0 0 0 240 54V66" fill="none" stroke="{LN}" stroke-width="17" stroke-linecap="round"/><path d="M322 36H258A18 18 0 0 0 240 54V66" fill="none" stroke="{MT}" stroke-width="10" stroke-linecap="round"/><path d="M196 88Q198 64 240 64T284 88Z" fill="{MT}" stroke="{LN}" stroke-width="4" stroke-linejoin="round"/>'
    s += pool(240, 398, 128)
    P = [('bas', '<circle cx="240" cy="152" r="31" {}/>'), ('sol', '<path d="M243 193H276Q306 194 309 224L317 296A12 12 0 0 1 293 300L284 244V292H243Z" {}/>'), ('sag', '<path d="M237 193H204Q174 194 171 224L163 296A12 12 0 0 0 187 300L196 244V292H237Z" {}/>'),
         ('govde', '<path d="M196 288H237V372H200Z" {}/>'), ('govde', '<path d="M243 288H284L280 372H243Z" {}/>'), ('ayak', '<path d="M199 368H237V386A8 8 0 0 1 229 394H186Q180 382 199 376Z" {}/>'), ('ayak', '<path d="M243 368H281V376Q300 382 294 394H251A8 8 0 0 1 243 386Z" {}/>')]
    for k, d in P: s += d.format(f'fill="{c(k)}" stroke="{WT2 if k in part else "#3E6D8B"}" stroke-width="3.500" stroke-linejoin="round"')
    # Su: başlıktan ilgili yere
    X = {'bas': [212, 226, 240, 254, 268], 'sag': [184, 198, 212, 224], 'sol': [256, 268, 282, 296], 'govde': [176, 196, 216, 264, 284, 304], 'ayak': []}
    xs = sorted({x for k in part for x in X[k]}); end = 118 if part == ['bas'] else 186
    for i, x in enumerate(xs):
        x0 = 240 + (x - 240) * .62
        s += f'<path d="M{x0:.0f} 94L{x} {end - (i % 2) * 10}" stroke="{WT2}" stroke-width="5" stroke-linecap="round" stroke-dasharray="15 11"/>'
    if part == ['bas']: s += drop(196, 176, .9) + drop(284, 176, .9) + drop(206, 206, .7) + drop(276, 208, .7)
    if part == ['sag']: s += drop(146, 232, .95) + drop(152, 280, .8) + drop(180, 332, .8)
    if part == ['sol']: s += drop(334, 232, .95) + drop(328, 280, .8) + drop(300, 332, .8)
    if 'govde' in part: s += drop(140, 236, .9) + drop(340, 240, .9) + drop(166, 344, .85) + drop(316, 342, .85) + drop(240, 318, .8)
    if part == ['ayak']: s += drop(160, 372, .95) + drop(322, 372, .95) + drop(240, 350, .8)
    return s

def scene_soap():
    s = tap(176, 104) + stream(176, 104, 244, 20) + pool(206, 386, 120)
    s += f'<rect x="196" y="246" width="170" height="96" rx="34" fill="#9BE0C8" stroke="{LN}" stroke-width="5"/><rect x="222" y="268" width="118" height="52" rx="22" fill="none" stroke="#5FBFA0" stroke-width="4"/>' + thin('M216 268Q220 256 236 254', 6, '#fff', .9)
    for x, y, r in ((186, 262, 27), (160, 300, 34), (208, 330, 30), (252, 344, 24), (128, 340, 20), (300, 352, 18), (350, 236, 14), (384, 214, 9), (118, 268, 12)):
        s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" fill-opacity=".86" stroke="{WT2}" stroke-width="2.500"/><path d="M{x-r*.5:.1f} {y-r*.2:.1f}A{r*.6:.1f} {r*.6:.1f} 0 0 1 {x:.1f} {y-r*.56:.1f}" fill="none" stroke="{WT2}" stroke-width="2.400" stroke-linecap="round" opacity=".7"/>'
    return s

def dua():
    h = ''
    for fx, x in ((1, 176), (-1, 304)):
        h += T(arm([(0, 104), (6, 20)], 34, [(-6, 150), (-1, 96)]) + T(hand('open'), 6, 22, 0, 1.3, 1), x, 318, 10 * fx, 1, fx)
    return bust('closed', 'smile') + h

def two(fn): return fn(1, 0) + fn(-1, 480)
SCENES = {
    'niyet': dua(),
    'eller': scene_hands(),
    'agiz': bust('open', 'puff', hands=T(cup(), 212, 262, 0, 1.25) + arm([(96, 392), (150, 306)], 32, [(66, 440), (104, 380)]) ) + drop(280, 268, .8) + drop(262, 290, .7),
    'burun': bust('closed', 'flat', hands=T(cup(), 208, 236, -4, 1.25) + arm([(92, 376), (146, 284)], 32, [(62, 426), (100, 364)])) + drop(276, 236, .8) + drop(258, 262, .7),
    'yuz': bust('closed', 'flat', True, two(lambda f, x: T(arm([(70, 408), (150, 296)], 34, [(44, 446), (82, 392)]) + T(hand('shut'), 148, 296, 14, 1.45, 1), x, 0, 0, 1, f))),
    'sagkol': scene_arm(),
    'solkol': T(scene_arm(), 480, 0, 0, 1, -1),
    'bas': bust('closed', 'smile', hands=limbs([([(82, 330), (66, 210), (118, 104)], 34)]) + limbs([([(86, 392), (82, 322)], 52)], SH) + T(hand('shut'), 116, 108, 64, 1.5, 1)) + drop(268, 48, .9) + drop(300, 66, .7) + drop(240, 34, .7),
    'kulak': bust('open', 'smile', hands=two(lambda f, x: T(limbs([([(62, 372), (112, 262)], 32)]) + limbs([([(40, 424), (68, 362)], 50)], SH) + T(point(), 112, 262, 16, 1.32, 1), x, 0, 0, 1, f))),
    'boyun': back() + two(lambda f, x: T(limbs([([(52, 376), (116, 306)], 32)]) + limbs([([(26, 420), (60, 368)], 50)], SH) + T(hand('shut'), 114, 306, 62, 1.42, -1), x, 0, 0, 1, f)),
    'sagayak': scene_foot(),
    'solayak': T(scene_foot(), 480, 0, 0, 1, -1),
    'temizlik': scene_soap(),
    'gusul_bas': person(['bas']), 'gusul_sag': person(['sag']), 'gusul_sol': person(['sol']), 'gusul_tum': person(['bas', 'sag', 'sol', 'govde', 'ayak']), 'gusul_ayak': person(['ayak']),
}

def svg(body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="420" viewBox="0 0 480 420"><defs><linearGradient id="z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9EFF9"/><stop offset="1" stop-color="#A9D6EA"/></linearGradient><clipPath id="k"><rect width="480" height="420" rx="0"/></clipPath></defs>'
            f'<g clip-path="url(#k)"><rect width="480" height="420" fill="url(#z)"/><circle cx="240" cy="196" r="170" fill="#fff" opacity=".42"/>{body}</g></svg>')

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images', 'abdest'); os.makedirs(out, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport=dict(width=480, height=420), device_scale_factor=1.5)
        for k, v in SCENES.items():
            g.set_content(f'<body style="margin:0">{svg(v)}</body>')
            Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(os.path.join(out, f'{k}.webp'), quality=84, method=6)
