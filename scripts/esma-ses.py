"""Esmaül Hüsna kayıtlarını isim isim böler → assets/audio/esma/NN.mp3 ve data/esmaSes.ts
  python3 scripts/esma-ses.py <ilk isim no>:<dosya.mp3> [...]      ör. 1:a.mp3 34:b.mp3 67:c.mp3
Her dosyada isimler sırayla, aralarında belirgin duraklamayla okunmuş olmalıdır. Beklenen sayı çıkmazsa hiçbir şey yazılmaz.
"""
import glob, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'audio', 'esma')


def split(path, count):
    """Sessizlik süresini kademeli deneyip tam `count` parça veren bölmeyi bulur."""
    for gap in (0.9, 0.75, 0.6, 0.5, 0.4, 0.32, 0.25):
        for db in (-40, -35, -45, -30):
            log = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', f'silencedetect=noise={db}dB:d={gap}', '-f', 'null', '-'], capture_output=True, text=True).stderr
            h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log).groups()
            total = int(h) * 3600 + int(m) * 60 + float(s)
            starts = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', log)]
            ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
            pos, parts = 0.0, []
            for i, a in enumerate(starts):
                if a - pos > 0.2:
                    parts.append((pos, a))
                pos = ends[i] if i < len(ends) else total
            if total - pos > 0.2:
                parts.append((pos, total))
            if len(parts) == count:
                return parts
    raise SystemExit(f'{path}: {count} isim beklenirken bu sayı bulunamadı; kayıtta duraklamalar yetersiz.')


jobs = sorted((int(a.split(':', 1)[0]), a.split(':', 1)[1]) for a in sys.argv[1:])
if not jobs or jobs[0][0] != 1:
    raise SystemExit(__doc__)
plan = []
for i, (first, path) in enumerate(jobs):
    last = jobs[i + 1][0] if i + 1 < len(jobs) else 100
    plan += [(first + k, path, a, b) for k, (a, b) in enumerate(split(path, last - first))]
os.makedirs(OUT, exist_ok=True)
for f in glob.glob(os.path.join(OUT, '*.mp3')):
    os.remove(f)
for no, path, a, b in plan:
    a, b = max(0, a - 0.06), b + 0.22
    fx = f'loudnorm=I=-17:TP=-1.5,afade=t=in:d=0.03,afade=t=out:st={b - a - 0.18:.3f}:d=0.18'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', path, '-af', fx, '-ac', '1', '-ar', '44100', '-b:a', '64k', os.path.join(OUT, f'{no:02}.mp3')], check=True)
lines = ''.join(f"  {no}: require('../assets/audio/esma/{no:02}.mp3') as AudioSource,\n" for no, *_ in plan)
with open(os.path.join(ROOT, 'data', 'esmaSes.ts'), 'w', encoding='utf8') as f:
    f.write("import type { AudioSource } from 'expo-audio';\n\n/** İsimlerin ses kayıtları; scripts/esma-ses.py yazar. */\nexport const ESMA_SES: Record<number, AudioSource> = {\n" + lines + '};\n')
print(len(plan), 'kayıt hazır')
