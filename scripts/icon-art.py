"""Taha simgesi (özgün): "طه" yazısında ط harfinin dikmesi, Tuvâ vadisindeki ateştir (Tâhâ 20:10-14).
Harf gövdeleri Amiri Quran yazı tipinin (SIL OFL) çizgilerinden; alev elle çizildi.
  pip install cairosvg pillow && python3 scripts/icon-art.py   → assets/*.png
"""
import io, os
import cairosvg
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')
# Yazı tipi birimleri, y yukarı. ه + ط gövdesi (dikmesiz)
HE = 'M256 439Q269 457 272 431Q273 421 277 392Q281 363 287 313Q293 264 296.5 234.5Q300 205 301 196Q309 115 335 99Q350 88 379 90L383 90.3L383 .3L379 0Q323 -4 296 28Q268 62 258 147Q230 94 200 82Q178 74 139 81Q97 89 80 103Q61 119 64 138Q67 160 83 192Q100 226 109 235Q162 286 235 325Q232 366 232 386Q232 406 241 418ZM242 264Q164 242 130 197Q126 191 133 187Q153 177 180 175.5Q207 174 241 181Q246 182 252 188Q251 204 248.5 223Q246 242 242 264Z'
TA = 'M0 90Q21 91 37.5 93Q54 95 66 96L118 146Q136 164 158 180Q303 296 375 316Q413 327 436 318Q472 305 501 250Q507 239 502 221Q484 158 451 107Q427 71 353 53Q262 32 173.5 18.5Q85 5 0 0ZM340 226Q330 226 319 223Q220 192 127 100Q223 108 300 122Q377 136 435 157Q442 159 438 164Q397 224 340 226Z'
FLAME = 'M134 208C72 236 40 300 50 376C62 462 138 520 132 700C226 610 250 480 226 376C208 296 178 240 134 208Z'

DEFS = '''<defs>
<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241C4E"/><stop offset="1" stop-color="#100D28"/></linearGradient>
<linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F59A3E"/><stop offset="1" stop-color="#FFCF70"/></linearGradient>
</defs>'''
SKY = '<rect width="1024" height="1024" fill="url(#night)"/>'


def word(scale, ink='#FFF7E8', fire='url(#fire)'):
    """طه yazısı, ortası (yazı birimi 472, 335) tuvalin ortasında."""
    return f'<g transform="translate(512,512) scale({scale},{-scale}) translate(-472,-335)"><path d="{HE}" fill="{ink}" fill-rule="evenodd"/><g transform="translate(379,0)"><path d="{TA}" fill="{ink}" fill-rule="evenodd"/><path d="{FLAME}" fill="{fire}"/></g></g>'


def save(body, name, size=1024):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">{DEFS}{body}</svg>'
    data = cairosvg.svg2png(bytestring=svg.encode(), output_width=1024, output_height=1024)
    Image.open(io.BytesIO(data)).convert('RGBA').resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), optimize=True)


if __name__ == '__main__':
    save(SKY + word(0.88), 'icon.png')
    # Uyarlanabilir simge: yazı ortadaki 66/108 güvenli alanın içinde kalır
    save(SKY, 'android-icon-background.png')
    save(word(0.6), 'android-icon-foreground.png')
    save(word(0.6, '#fff', '#fff'), 'android-icon-monochrome.png')
    save(word(0.98), 'splash-icon.png', 512)
    save(SKY + word(1.02), 'favicon.png', 48)
