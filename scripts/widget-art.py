"""Taha widget çizimi (özgün): iki renklendirilebilir katman üretir, widget'ta temaya göre boyanır.
  nur_art_mosque.png : cami silueti (beyaz + alfa)     nur_art_glow.png : hilal, yıldız, alem, pencere ışıkları (beyaz + alfa)
Çalıştırma: pip install cairocffi && python scripts/widget-art.py"""
import math, os, random
import cairocffi as cairo

W, H = 1000, 520
OUT = [os.path.join(os.path.dirname(__file__), '..', *p) for p in (('widgets', 'android', 'res', 'drawable-nodpi'), ('assets', 'images', 'widget'))]


def surface():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    return s, cairo.Context(s)


def shade(c, x0, x1, light, dark):
    g = cairo.LinearGradient(x0, 0, x1, 0)
    g.add_color_stop_rgba(0, 1, 1, 1, dark)
    g.add_color_stop_rgba(.38, 1, 1, 1, light)
    g.add_color_stop_rgba(1, 1, 1, 1, dark * .7)
    c.set_source(g)


def cut(c):
    """Arkadaki şekli sil: öndeki yarı saydam parça arkadakiyle karışmasın."""
    c.set_operator(cairo.OPERATOR_CLEAR); c.fill_preserve(); c.set_operator(cairo.OPERATOR_OVER)


def dome(c, x, base, r, squash=.82, light=.62, dark=.26):
    h = r * squash
    c.new_path(); c.move_to(x - r, base)
    c.curve_to(x - r, base - h * .72, x - r * .52, base - h * 1.0, x, base - h * 1.12)
    c.curve_to(x + r * .52, base - h * 1.0, x + r, base - h * .72, x + r, base)
    c.close_path(); cut(c); shade(c, x - r, x + r, light, dark); c.fill_preserve()
    c.save(); c.clip(); c.set_source_rgba(1, 1, 1, .10); c.set_line_width(1.6)
    for k in (-.72, -.42, -.14, .14, .42, .72):
        c.move_to(x, base - h * 1.12); c.curve_to(x + r * k * .9, base - h * .95, x + r * k * 1.1, base - h * .5, x + r * k * 1.08, base); c.stroke()
    c.restore()
    return base - h * 1.12


def box(c, x0, y0, x1, y1, light=.5, dark=.22):
    c.rectangle(x0, y0, x1 - x0, y1 - y0); cut(c); shade(c, x0, x1, light, dark); c.fill()


def minaret(c, g, x, base, top, w, back=False):
    span = base - top
    cap = top + span * .20
    box(c, x - w / 2, cap, x + w / 2, base, .74, .30)
    c.move_to(x - w * .62, cap); c.line_to(x, top); c.line_to(x + w * .62, cap); c.close_path(); cut(c); shade(c, x - w * .62, x + w * .62, .56, .26); c.fill()
    for f in (.36, .60):
        y = top + span * f
        c.move_to(x - w * .5, y + 15); c.line_to(x - w * .98, y); c.line_to(x + w * .98, y); c.line_to(x + w * .5, y + 15); c.close_path(); cut(c); shade(c, x - w, x + w, .85, .38); c.fill()
        box(c, x - w * .98, y - 10, x + w * .98, y, .66, .30)
        if back and f > .5:
            continue  # alt pencere öndeki kubbenin arkasında kalır
        g.set_source_rgba(1, 1, 1, .75); g.rectangle(x - w * .13, y - 30, w * .26, 17); g.fill()
    alem(g, x, top, 13)


def alem(g, x, y, s):
    g.set_source_rgba(1, 1, 1, .95); g.set_line_width(2.4)
    g.move_to(x, y + 2); g.line_to(x, y - s); g.stroke()
    g.arc(x, y - s * .45, s * .17, 0, 7); g.fill()
    crescent(g, x, y - s * 1.32, s * .36, -math.pi / 2, .95)


def crescent(g, x, y, r, rot, a):
    g.save(); g.translate(x, y); g.rotate(rot)
    # dış yay ile kaydırılmış iç yayın kesişimi
    d, r2 = r * .42, r * .80
    cx = (d * d + r * r - r2 * r2) / (2 * d); t = math.acos(cx / r); t2 = math.acos((cx - d) / r2)
    g.new_path(); g.arc(0, 0, r, t, 2 * math.pi - t); g.arc_negative(d, 0, r2, 2 * math.pi - t2, t2); g.close_path()
    g.set_source_rgba(1, 1, 1, a); g.fill(); g.restore()


def star(g, x, y, r, a):
    g.new_path()
    for i in range(8):
        q = r if i % 2 == 0 else r * .26
        t = i * math.pi / 4 - math.pi / 2
        (g.line_to if i else g.move_to)(x + q * math.cos(t), y + q * math.sin(t))
    g.close_path(); g.set_source_rgba(1, 1, 1, a); g.fill()


def windows(c, g, xs, y, w, h, a=.8):
    for x in xs:
        g.new_path(); g.move_to(x - w / 2, y + h); g.line_to(x - w / 2, y + w / 2); g.arc(x, y + w / 2, w / 2, math.pi, 2 * math.pi); g.line_to(x + w / 2, y + h); g.close_path()
        g.set_source_rgba(1, 1, 1, a); g.fill()


ms, c = surface(); gs, g = surface()
rnd = random.Random(7)
B = 452  # zemin çizgisi
X = 690
# arka minareler
minaret(c, g, X - 118, B - 30, 150, 15, True); minaret(c, g, X + 118, B - 30, 150, 15, True)
# ana kubbe ve kasnak
top = dome(c, X, 262, 98); alem(g, X, top, 26)
box(c, X - 104, 260, X + 104, 290, .60, .28)
windows(c, g, [X - 84 + i * 24 for i in range(8)], 266, 9, 18)
# yarım kubbeler: iki kademe
for dx, y, r in ((-104, 330, 54), (104, 330, 54)):
    t = dome(c, X + dx, y, r, .78, .54, .24); alem(g, X + dx, t, 11)
dome(c, X, 338, 80, .62, .66, .30)
box(c, X - 164, 328, X + 164, 372, .50, .22)
windows(c, g, [X - 146 + i * 26.5 for i in range(12)], 338, 10, 22, .72)
for i in range(7):
    t = dome(c, X - 168 + i * 56, 392, 27, .72, .56, .24); alem(g, X - 168 + i * 56, t, 7)
box(c, X - 200, 390, X + 200, B + 40, .44, .18)
# revak kemerleri
for i in range(9):
    x = X - 172 + i * 43
    windows(c, g, [x], 408, 24, 60, .34 if i != 4 else .85)
# ön minareler
minaret(c, g, X - 224, B + 20, 62, 21); minaret(c, g, X + 224, B + 20, 62, 21)
# ağaçlar ve zemin
for i in range(26):
    x = 330 + i * 27 + rnd.uniform(-8, 8); h = rnd.uniform(34, 78) * (1 if abs(x - X) > 150 else .55); w = h * .20
    c.new_path(); c.move_to(x - w, H); c.curve_to(x - w * 1.3, H - h * .7 - 20, x - w * .2, H - h - 20, x, H - h - 34)
    c.curve_to(x + w * .2, H - h - 20, x + w * 1.3, H - h * .7 - 20, x + w, H); c.close_path(); cut(c); c.set_source_rgba(1, 1, 1, .17); c.fill()
    g.set_operator(cairo.OPERATOR_CLEAR); g.new_path(); g.move_to(x - w, H); g.curve_to(x - w * 1.3, H - h * .7 - 20, x - w * .2, H - h - 20, x, H - h - 34)
    g.curve_to(x + w * .2, H - h - 20, x + w * 1.3, H - h * .7 - 20, x + w, H); g.close_path(); g.fill(); g.set_operator(cairo.OPERATOR_OVER)
# gökyüzü
crescent(g, 566, 88, 32, -.55, .95)
for x, y, r, a in ((330, 70, 11, .8), (418, 168, 8, .6), (640, 48, 8, .6), (756, 84, 11, .8), (842, 40, 8, .7), (250, 150, 6, .5), (470, 40, 5, .5), (372, 262, 6, .45), (838, 170, 6, .5), (968, 120, 8, .6), (180, 50, 5, .4)):
    star(g, x, y, r, a)
# sola ve alta doğru erime: yazı alanı temiz, köşeler yumuşak kalsın
for ctx, left in ((c, (300, 470)), (g, (120, 330))):
    ctx.set_operator(cairo.OPERATOR_DEST_IN)
    m = cairo.LinearGradient(left[0], 0, left[1], 0); m.add_color_stop_rgba(0, 0, 0, 0, 0); m.add_color_stop_rgba(1, 0, 0, 0, 1); ctx.set_source(m); ctx.paint()
    m = cairo.LinearGradient(0, H * .84, 0, H); m.add_color_stop_rgba(0, 0, 0, 0, 1); m.add_color_stop_rgba(1, 0, 0, 0, .25); ctx.set_source(m); ctx.paint()
for d in OUT:
    os.makedirs(d, exist_ok=True)
    ms.write_to_png(os.path.join(d, 'nur_art_mosque.png')); gs.write_to_png(os.path.join(d, 'nur_art_glow.png'))
