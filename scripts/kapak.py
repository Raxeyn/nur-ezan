"""Çalan sesin kapak resimleri (Dynamic Island, bildirim, kilit ekranı, mini oynatıcı) → assets/images/kapak/
Çizim özgündür; yazı Amiri Quran (SIL OFL). Küçük adada da okunsun diye tek büyük öğe kullanılır.
  python3 scripts/kapak.py   (playwright + chromium gerekir)"""
import base64, io, math, os, re
from PIL import Image
from playwright.sync_api import sync_playwright

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(R, 'assets', 'images', 'kapak')
b64 = lambda *p: base64.b64encode(open(os.path.join(R, *p), 'rb').read()).decode()
FONT = b64('node_modules', '@expo-google-fonts', 'amiri-quran', '400Regular', 'AmiriQuran_400Regular.ttf')


def star(r, k=.765, n=8, rot=0):
    """Sekiz köşeli yıldız (iki kare)"""
    p = []
    for i in range(n * 2):
        a = math.pi * i / n + rot
        q = r if i % 2 == 0 else r * k
        p.append(f'{320 + q * math.sin(a):.1f},{320 - q * math.cos(a):.1f}')
    return ' '.join(p)


def art(c0, c1, c2):
    lattice = ''.join(f'<g transform="translate({x * 160 + (y % 2) * 80 - 320},{y * 80 - 320})"><polygon points="{star(74)}"/></g>' for x in range(-1, 6) for y in range(-1, 10))
    return f'''<svg width="640" height="640" viewBox="0 0 640 640" style="position:absolute;inset:0"><defs>
<radialGradient id="b" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="{c2}"/><stop offset=".55" stop-color="{c1}"/><stop offset="1" stop-color="{c0}"/></radialGradient>
<radialGradient id="f"><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="m"><rect width="640" height="640" fill="url(#f)"/></mask>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFEBB8"/><stop offset=".5" stop-color="#D9A549"/><stop offset="1" stop-color="#F8DC9A"/></linearGradient></defs>
<rect width="640" height="640" fill="url(#b)"/><g mask="url(#m)" fill="none" stroke="#F2C978" stroke-opacity=".22" stroke-width="2">{lattice}</g>
<polygon points="{star(296)}" fill="{c0}" fill-opacity=".42" stroke="url(#g)" stroke-width="9" stroke-linejoin="round"/>
<polygon points="{star(270)}" fill="none" stroke="url(#g)" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"/>'''


TEXT = '<div id="t">%s</div>'
WAVES = ''.join(f'<rect x="{320 + i * 38 - 11}" y="{330 - h / 2}" width="22" height="{h}" rx="11" fill="url(#g)"/>' for i, h in zip(range(-5, 6), (44, 92, 150, 86, 210, 300, 210, 86, 150, 92, 44)))
GREEN, NAVY = ('#021512', '#07362B', '#12604A'), ('#070C24', '#14235A', '#2C4697')
SETS = {'kuran': (GREEN, 'قُرْآن'), 'dua': (('#1A0A26', '#43205E', '#7A4396'), 'دُعَاء'), 'namaz': (('#1F0E06', '#5B3013', '#9A5A26'), 'صَلَاة')}

# Yazının gerçek mürekkep kutusunu ölçüp yıldızın ortasına sığdırır
FIT = '''async(box)=>{await document.fonts.load("200px Q");const t=document.getElementById("t");const c=document.createElement("canvas");c.width=2400;c.height=900;const x=c.getContext("2d",{willReadFrequently:true});
x.font="200px Q";x.direction="rtl";x.textAlign="center";x.fillText(t.textContent,1200,450);const d=x.getImageData(0,0,2400,900).data;let a=2400,b=0,e=900,f=0;for(let i=3;i<d.length;i+=4)if(d[i]>40){const p=(i-3)/4,X=p%2400,Y=(p/2400)|0;if(X<a)a=X;if(X>b)b=X;if(Y<e)e=Y;if(Y>f)f=Y}
const s=Math.min(box[0]/(b-a),box[1]/(f-e));t.remove();const o=document.createElement("canvas");o.width=o.height=640;o.style="position:absolute;left:0;top:0";const y=o.getContext("2d");
y.shadowColor="rgba(0,0,0,.55)";y.shadowBlur=14;y.shadowOffsetY=5;const g=y.createLinearGradient(0,200,0,440);g.addColorStop(0,"#FFF6DA");g.addColorStop(.55,"#EDBE64");g.addColorStop(1,"#FFE6AE");y.fillStyle=g;
y.font=200*s+"px Q";y.direction="rtl";y.textAlign="center";y.fillText(t.textContent,320+(1200-(a+b)/2)*s,320+(450-(e+f)/2)*s);document.body.appendChild(o)}'''

names = re.findall(r"^  \['([^']+)', '", open(os.path.join(R, 'data', 'esma.ts'), encoding='utf8').read(), re.M)
assert len(names) == 99
os.makedirs(os.path.join(OUT, 'esma'), exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={'width': 640, 'height': 640})

    def shot(path, body, text=None, size=512, q=86):
        g.set_content(f'<style>@font-face{{font-family:Q;src:url(data:font/ttf;base64,{FONT})}}*{{margin:0}}</style>{body}</svg>' + (TEXT % text if text else ''))
        if text:
            g.evaluate(FIT, [400, 270])
        im = Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((size, size), Image.LANCZOS)
        im.save(os.path.join(OUT, path), quality=q, optimize=True, progressive=False)

    for k, (c, t) in SETS.items():
        shot(f'{k}.jpg', art(*c), t)
    shot('radyo.jpg', art('#04141F', '#0B3A55', '#1C6D90') + WAVES)
    for i, t in enumerate(names, 1):
        shot(f'esma/{i:02}.jpg', art(*NAVY), t, 320, 80)
    b.close()
# Ezan kapağı uygulama simgesinin kendisidir
Image.open(os.path.join(R, 'assets', 'icon.png')).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'ezan.jpg'), quality=88, optimize=True)
with open(os.path.join(R, 'data', 'kapaklar.ts'), 'w', encoding='utf8') as f:
    f.write("/** Çalan sesin kapak resimleri; scripts/kapak.py yazar. */\nexport const KAPAK = {\n" + ''.join(f"  {k}: require('../assets/images/kapak/{k}.jpg') as number,\n" for k in ('ezan', 'kuran', 'dua', 'namaz', 'radyo')) + "};\n\n/** Esmaül Hüsna: her ismin kendi kapağı */\nexport const ESMA_KAPAK: Record<number, number> = {\n" + ''.join(f"  {i}: require('../assets/images/kapak/esma/{i:02}.jpg') as number,\n" for i in range(1, 100)) + '};\n')
