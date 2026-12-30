"""Namaz rehberinin eksik seslerini ElevenLabs kayıtlarından keser (yapay ses).

Kullanım: python3 scripts/namaz-ses.py arapca.mp3 niyet-erkek.mp3 kadin.mp3
Zamanlar kayıtların kelime zamanlarından alınmıştır (saniye); yeni kayıtta güncellenmelidir.
"""
import subprocess
import sys

VAKIT = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']
N = 'assets/audio/namaz'
KESIM = [
    # süre, {hedef: (başlangıç, bitiş)}
    (17.28, {f'{N}/erkek/tekbir': (0.12, 2.1), f'{N}/erkek/selam': (3.0, 5.9), 'assets/audio/dualar/sifa-1': (6.66, 17.28)}),
    (28.32, {f'{N}/erkek/niyet_{v}': t for v, t in zip(VAKIT, [(0.12, 5.6), (6.02, 11.4), (12.02, 17.5), (17.78, 23.3), (23.54, 28.32)])}),
    (35.76, {
        f'{N}/kadin/tekbir': (0.12, 2.3),
        f'{N}/kadin/selam': (3.36, 6.5),
        **{f'{N}/kadin/niyet_{v}': t for v, t in zip(VAKIT, [(7.38, 12.8), (13.22, 18.85), (19.06, 24.85), (24.98, 30.75), (30.82, 35.76)])},
    }),
]

for src, (sure, parcalar) in zip(sys.argv[1:], KESIM, strict=True):
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
    if abs(d - sure) > 0.4:
        sys.exit(f'{src}: süre {d:.2f} sn, beklenen {sure}. Dosyaların sırası yanlış olabilir.')
    for hedef, (a, b) in parcalar.items():
        n = b - a
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(n), '-i', src, '-af',
                        f'afade=t=in:d=0.03,afade=t=out:st={n - 0.12:.2f}:d=0.12,loudnorm=I=-18:TP=-2,apad=pad_dur=0.25',
                        '-ac', '1', '-ar', '44100', '-b:a', '96k', f'{hedef}.mp3'], check=True)
        print(hedef)
