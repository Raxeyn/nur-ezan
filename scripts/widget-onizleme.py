"""Widget seçim ekranındaki örnek resimler → widgets/android/res/drawable/nur_preview_*.png
Kenardan kenara dolu ve köşesiz: telefon kendi köşesini keser, arkada beyaz kenar kalmaz.
  pip install playwright && playwright install chromium && python3 scripts/widget-onizleme.py"""
import base64, os
from playwright.sync_api import sync_playwright

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
b64 = lambda *p: base64.b64encode(open(os.path.join(R, *p), 'rb').read()).decode()
MOSQUE, GLOW = (b64('assets', 'images', 'widget', f'nur_art_{n}.png') for n in ('mosque', 'glow'))
FONT = b64('node_modules', '@expo-google-fonts', 'amiri-quran', '400Regular', 'AmiriQuran_400Regular.ttf')
CSS = f'''@font-face{{font-family:Q;src:url(data:font/ttf;base64,{FONT})}}
*{{box-sizing:border-box;margin:0}}body{{font-family:Roboto,Inter,"Noto Sans",sans-serif;color:#F7F1E3}}
.w{{position:relative;width:330px;height:var(--h);background:linear-gradient(135deg,#031A15,#07362B 60%,#0C4637);overflow:hidden;padding:14px 18px;display:flex;flex-direction:column;justify-content:center}}
.a{{position:absolute;right:0;bottom:0;height:100%;aspect-ratio:1000/520;-webkit-mask-size:100% 100%}}
.t{{position:relative}}.k{{color:#F2C978;font-weight:700;font-size:12px}}.b{{font-weight:700}}.p{{background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.16);border-radius:14px}}
.r{{display:flex;align-items:center}}.c{{flex:1;text-align:center;padding:5px 0;border-radius:11px;font-size:11.5px;color:#C9CFC6}}.c b{{display:block;font-size:13.5px}}.on{{background:rgba(242,201,120,.25);color:#F2C978}}'''
art = lambda o: f'<div class="a" style="background:#2E7A63;opacity:{o};-webkit-mask-image:url(data:image/png;base64,{MOSQUE})"></div><div class="a" style="background:#F2C978;opacity:{o};-webkit-mask-image:url(data:image/png;base64,{GLOW})"></div>'
times = '<div class="t r p" style="margin-top:10px;padding:3px">' + ''.join(f'<div class="c{" on" if n == "Akşam" else ""}">{n}<b>{t}</b></div>' for n, t in (('İmsak', '06:47'), ('Öğle', '13:09'), ('İkindi', '15:29'), ('Akşam', '17:50'), ('Yatsı', '19:16'))) + '</div>'
V = {
    'prayer': (160, art(.9) + '<div class="t r"><span class="k" style="flex:1">SIRADAKİ VAKİT</span><span class="p" style="padding:2px 10px;font-size:12px">İstanbul</span></div><div class="t r" style="margin-top:4px;font-size:23px"><span class="b">Akşam</span><span class="b" style="flex:1;margin-left:8px;color:#F2C978">17:50</span><span class="p b" style="padding:4px 10px;font-size:14px">1:24:10 kaldı</span></div>' + times),
    'lock': (110, art(.5) + '<div class="t r p" style="align-self:center;padding:6px 14px;font-size:17px"><span class="b">Akşam</span><span class="b" style="margin:0 10px 0 6px;color:#F2C978">17:50</span><span style="font-size:14px">1:24:10 kaldı</span></div>' + times.replace('10px', '6px')),
    'ayet': (160, art(.45) + '<div class="t k">GÜNÜN AYETİ</div><div class="t" dir="rtl" style="font:24px/54px Q">إِنَّ مَعَ الْعُسْرِ يُسْرًا</div><div class="t" style="font-size:14px;font-weight:500">“Şüphesiz zorlukla beraber bir kolaylık vardır.”</div><div class="t" style="margin-top:3px;font-size:12px;color:#C9CFC6">İnşirâh 94:6</div>'),
    'dua': (160, art(.45) + '<div class="t k">GÜNÜN DUASI</div><div class="t" dir="rtl" style="font:24px/54px Q">رَبِّ زِدْنِي عِلْمًا</div><div class="t" style="font-size:14px;font-weight:500">“Rabbim, ilmimi artır.”</div><div class="t" style="margin-top:3px;font-size:12px;color:#C9CFC6">Tâhâ 20:114</div>'),
    'hijri': (160, art(.75) + '<div class="t k">GÜNLÜK HİCRÎ TAKVİM</div><div class="t b" style="margin-top:8px;font-size:25px">20 Recep 1448</div><div class="t" style="margin-top:3px;font-size:14px;color:#DDE2DA">29 Aralık Salı</div><div class="t" style="margin-top:10px;font-size:14px;color:#F6E3BC">İstanbul, bereketli günler</div>'),
}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    g = b.new_page(viewport={'width': 330, 'height': 160}, device_scale_factor=2)
    for name, (h, body) in V.items():
        g.set_viewport_size({'width': 330, 'height': h})
        g.set_content(f'<style>{CSS}</style><div class="w" style="--h:{h}px">{body}</div>')
        g.wait_for_timeout(300)
        g.screenshot(path=os.path.join(R, 'widgets', 'android', 'res', 'drawable', f'nur_preview_{name}.png'))
    b.close()
