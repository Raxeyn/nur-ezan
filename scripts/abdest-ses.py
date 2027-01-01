"""Abdest ve gusül anlatımının tek parça ElevenLabs kaydını adımlara böler (yapay ses).

Kullanım: python3 scripts/abdest-ses.py kayit.mp3
Metin ve sıra: scripts/abdest-metin.json. Çıktı: assets/audio/abdest/*.mp3 ve data/abdestSes.ts
"""
import json
import os
import re
import subprocess
import sys

import numpy as np

METIN = json.load(open('scripts/abdest-metin.json'))
OUT = 'assets/audio/abdest'
# Gusülde elleri, ağzı ve burnu yıkama anlatımı abdestle aynıdır
GUSUL = {'niyet': 'niyet_gusul', 'eller': 'eller', 'temizlik': 'temizlik', 'agiz': 'agiz', 'burun': 'burun', 'abdest': 'gusul_abdest', 'bas': 'gusul_bas', 'sag': 'gusul_sag', 'sol': 'gusul_sol', 'tum': 'gusul_tum', 'ayak': 'gusul_ayak'}
ABDEST = {'niyet': 'niyet_abdest', **{k: k for k in ('eller', 'agiz', 'burun', 'yuz', 'sagkol', 'solkol', 'bas', 'kulak', 'boyun', 'sagayak', 'solayak')}}

src = sys.argv[1]
SR = 16000
x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-']), np.int16).astype(float)
total = len(x) / SR
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
ends = [float(v) for v in re.findall(r'silence_end: ([\d.]+)', log)]
gaps = [(e - d, e) for e, d in zip(ends, [float(v) for v in re.findall(r'silence_duration: ([\d.]+)', log)])]
gaps = [g for g in gaps if g[0] > 0.3 and g[1] < total - 0.3]
# Paragraf sınırı: uzun sessizlik ve metin uzunluğuna göre beklenen yere yakınlık birlikte (dinamik programlama)
uz = np.array([len(t) + 12 for _, t in METIN], float)
bek = np.cumsum(uz)[:-1] / uz.sum() * total
n, m = len(bek), len(gaps)
INF = 1e9
best = np.full((n + 1, m + 1), INF)
best[0, :] = 0
back = {}
for i in range(1, n + 1):
    for j in range(i, m + 1):
        a, b = gaps[j - 1]
        cost = best[i - 1, j - 1] + ((a + b) / 2 - bek[i - 1]) ** 2 * 0.15 - 6 * min(b - a, 1.5)
        best[i, j], back[i, j] = min((best[i, j - 1], back.get((i, j - 1))), (cost, j), key=lambda t: t[0])
j, cuts = m, []
for i in range(n, 0, -1):
    k = back[i, j]
    cuts.append(gaps[k - 1])
    j = k - 1
cuts = cuts[::-1]
basla = [0.0] + [c[1] for c in cuts]
bit = [c[0] for c in cuts] + [total]
os.makedirs(OUT, exist_ok=True)
for (ad, metin), a, b in zip(METIN, basla, bit):
    a, b = max(0, a - 0.06), min(total, b + 0.14)
    sure = b - a
    print(f'{ad:14} {a:6.2f}-{b:6.2f} {sure:5.2f} sn, {len(metin) / sure:4.1f} harf/sn')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{sure:.3f}', '-i', src, '-af', f'afade=t=in:d=0.02,afade=t=out:st={sure - 0.1:.2f}:d=0.1,loudnorm=I=-17:TP=-2,apad=pad_dur=0.2', '-ac', '1', '-ar', '44100', '-b:a', '80k', f'{OUT}/{ad}.mp3'], check=True)
satir = [f"  '{g}-{k}': require('../{OUT}/{v}.mp3') as AudioSource," for g, h in (('abdest', ABDEST), ('gusul', GUSUL)) for k, v in h.items()]
bas = open('data/abdestSes.ts').read().split(' = {')[0]
open('data/abdestSes.ts', 'w').write(bas + ' = {\n' + '\n'.join(satir) + '\n};\n')
