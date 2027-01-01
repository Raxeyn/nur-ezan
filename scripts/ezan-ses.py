"""Ezan ve uyarı seslerini telefonda güvenle çalacak hâle getirir (bir kez çalıştırılır; kaynak: git geçmişindeki dosyalar).

- Hepsi aynı ses yüksekliğinde (-14 LUFS), tek kanal, 44,1 kHz; etiket ve kapak resmi yok.
- Bir iki saniyelik uyarılar duyulacak uzunlukta tekrar eder.
- Kısa ezanlar, tam ezan kayıtlarının ilk tekbirleridir.
Kullanım: python3 scripts/ezan-ses.py <kaynak klasör> <hedef klasör>
"""
import json, pathlib, re, subprocess, sys

src, dst = map(pathlib.Path, sys.argv[1:3])
# ad: (tekrar, aradaki sessizlik)
REPEAT = {'davul': (3, 0.25), 'ding_dong': (3, 0.7), 'siren': (8, 0.1), 'kus_sesi': (5, 0.6), 'masa_saati': (9, 0.15), 'melodi_2': (2, 0.4), 'uyandirma_3': (2, 0.4)}
CUT = {'kisa_ezan_1': 'istanbul', 'kisa_ezan_2': 'kudus', 'kisa_ezan_3': 'misir'}
CUT_LEN = {'kisa_ezan_1': 4.7, 'kisa_ezan_2': 13.9, 'kisa_ezan_3': 13.6}

def run(*a):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *map(str, a)], capture_output=True, text=True, check=True).stderr

def build(name, kind, chain, source):
    base = f'aresample=44100,aformat=channel_layouts=mono,{chain}' if chain else 'aresample=44100,aformat=channel_layouts=mono'
    log = run('-i', source, '-filter_complex', f'[0:a]{base},loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-')
    m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', log).group(0))
    norm = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},aresample=44100"
    out = dst / kind / f'{name}.mp3'
    out.parent.mkdir(parents=True, exist_ok=True)
    run('-i', source, '-filter_complex', f'[0:a]{base},{norm}', '-map_metadata', '-1', '-ac', '1', '-b:a', '64k' if kind == 'ezan' else '96k', '-write_xing', '1', out)

for f in sorted((src / 'ezan').glob('*.mp3')):
    build(f.stem, 'ezan', '', f)
for f in sorted((src / 'uyari').glob('*.mp3')):
    n = f.stem
    if n in CUT:
        d = CUT_LEN[n]
        build(n, 'uyari', f'atrim=0:{d},afade=t=out:st={d - 0.5}:d=0.5', src / 'ezan' / f'{CUT[n]}.mp3')
    elif n in REPEAT:
        k, gap = REPEAT[n]
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout)
        size = int((dur + gap) * 44100)
        build(n, 'uyari', f'apad=whole_len={size},atrim=end_sample={size},aloop=loop={k - 1}:size={size}', f)
    else:
        build(n, 'uyari', '', f)
