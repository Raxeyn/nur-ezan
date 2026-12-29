"""Taha simgesi (özgün): "طه" yazısında ط harfinin dikmesi, Tuvâ vadisindeki ateştir (Tâhâ 20:10-14).
Harf gövdeleri Amiri Quran yazı tipinin (SIL OFL) çizgilerinden; alev, vadi ve ışık elle çizildi.
  pip install cairosvg pillow && python3 scripts/icon-art.py   → assets/*.png
"""
import io, os
import cairosvg
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')
# Yazı tipi birimleri, y yukarı. ه + ط gövdesi (dikmesiz)
HE = 'M256 439Q269 457 272 431Q273 421 277 392Q281 363 287 313Q293 264 296.5 234.5Q300 205 301 196Q309 115 335 99Q350 88 379 90L383 90.3L383 .3L379 0Q323 -4 296 28Q268 62 258 147Q230 94 200 82Q178 74 139 81Q97 89 80 103Q61 119 64 138Q67 160 83 192Q100 226 109 235Q162 286 235 325Q232 366 232 386Q232 406 241 418ZM242 264Q164 242 130 197Q126 191 133 187Q153 177 180 175.5Q207 174 241 181Q246 182 252 188Q251 204 248.5 223Q246 242 242 264Z'
TA = 'M0 90Q21 91 37.5 93Q54 95 66 96L118 146Q136 164 158 180Q303 296 375 316Q413 327 436 318Q472 305 501 250Q507 239 502 221Q484 158 451 107Q427 71 353 53Q262 32 173.5 18.5Q85 5 0 0ZM340 226Q330 226 319 223Q220 192 127 100Q223 108 300 122Q377 136 435 157Q442 159 438 164Q397 224 340 226Z'
FLAME = 'M128 205C70 250 34 318 44 402C54 492 128 560 116 690C113 730 104 752 92 776C176 736 224 640 214 548C211 520 204 500 206 474C222 490 232 508 236 530C264 440 240 282 128 205Z'
CORE = 'M132 240C96 280 82 332 92 384C102 438 146 478 148 548C190 480 186 420 180 378C174 326 166 280 132 240Z'

DEFS = '''<defs>
<radialGradient id="sky" cx=".55" cy=".42" r=".8"><stop offset="0" stop-color="#3A2A6B"/><stop offset=".45" stop-color="#1B1740"/><stop offset="1" stop-color="#090A18"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#FFB45A" stop-opacity=".62"/><stop offset=".4" stop-color="#F0743A" stop-opacity=".24"/><stop offset="1" stop-color="#F0743A" stop-opacity="0"/></radialGradient>
<linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8A3D"/><stop offset=".55" stop-color="#FFB547"/><stop offset="1" stop-color="#FFD98A"/></linearGradient>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E2"/><stop offset="1" stop-color="#F3D9A8"/></linearGradient>
<linearGradient id="hillA" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A2F63"/><stop offset="1" stop-color="#120F2B"/></linearGradient>
<linearGradient id="hillB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5A3560"/><stop offset="1" stop-color="#120F2B"/></linearGradient>
</defs>'''


def word(scale, cx, cy, ink='url(#ink)', fire='url(#fire)', core='#FFF3CF'):
    """Yazının ortası (yazı birimi 472, 365) verilen noktaya gelir."""
    parts = [f'<path d="{HE}" fill="{ink}" fill-rule="evenodd"/>', f'<g transform="translate(379,0)"><path d="{TA}" fill="{ink}" fill-rule="evenodd"/><path d="{FLAME}" fill="{fire}"/>']
    if core:
        parts.append(f'<path d="{CORE}" fill="{core}" opacity=".9"/>')
    return f'<g transform="translate({cx},{cy}) scale({scale},{-scale}) translate(-472,-365)">{"".join(parts)}</g></g>'


def background(cx, cy, r):
    hills = '<path d="M0 690Q190 700 330 800T512 1024H0Z" fill="url(#hillA)"/><path d="M1024 640Q850 670 730 790T512 1024H1024Z" fill="url(#hillB)"/>'
    return f'<rect width="1024" height="1024" fill="url(#sky)"/>{hills}<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#glow)"/>'


def png(body, size=1024):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">{DEFS}{body}</svg>'
    data = cairosvg.svg2png(bytestring=svg.encode(), output_width=1024, output_height=1024)
    return Image.open(io.BytesIO(data)).convert('RGBA').resize((size, size), Image.LANCZOS)


def flame_at(scale, cx, cy):
    return cx + (379 + 135 - 472) * scale, cy - (430 - 365) * scale


def save(img, name):
    img.save(os.path.join(OUT, name), optimize=True)


if __name__ == '__main__':
    fx, fy = flame_at(0.86, 512, 520)
    save(png(background(fx, fy, 430) + word(0.86, 512, 520)), 'icon.png')
    # Uyarlanabilir simge: yazı ortadaki 66/108 güvenli alanın içinde kalır
    fx, fy = flame_at(0.62, 512, 516)
    save(png(background(fx, fy, 330)), 'android-icon-background.png')
    save(png(word(0.62, 512, 516)), 'android-icon-foreground.png')
    save(png(word(0.62, 512, 516, '#fff', '#fff', None)), 'android-icon-monochrome.png')
    fx, fy = flame_at(0.95, 512, 512)
    save(png(f'<circle cx="{fx}" cy="{fy}" r="420" fill="url(#glow)"/>' + word(0.95, 512, 512), 512), 'splash-icon.png')
    fx, fy = flame_at(1.02, 512, 520)
    save(png(background(fx, fy, 430) + word(1.02, 512, 520), 48), 'favicon.png')
