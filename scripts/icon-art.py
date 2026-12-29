"""Uygulama simgesi: assets/kaynak/simge.jpg (kullanıcının verdiği resim) → assets/*.png
Telefonlar simgeyi kendi biçiminde (yuvarlak, köşeli) keser; bu yüzden resmin altın çerçevesi ve köşeleri kaldırılıp
zemin dışa doğru sürdürülür, hilal ve cami güvenli alanda kalır.
  pip install opencv-python-headless pillow numpy && python3 scripts/icon-art.py
"""
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', 'assets')
src = np.asarray(Image.open(os.path.join(HERE, '..', 'assets', 'kaynak', 'simge.jpg')).convert('RGB')).astype(np.float32)
H, W = src.shape[:2]

# Çerçevenin içi (altın çizgi hariç)
inner = Image.new('L', (W, H), 0)
ImageDraw.Draw(inner).rounded_rectangle((86, 80, 1167, 1172), 262, fill=255)
inside = np.asarray(inner) > 127

PAD = 260
big = np.pad(src, ((PAD, PAD), (PAD, PAD), (0, 0)))
known = np.pad(inside, PAD).astype(np.float32)
# Zemini dışa sürdür: parlak öğeler sızmasın diye koyu pikseller kullanılır, uzaklaştıkça yumuşar
dark = known * (big.max(axis=2) < 75)
fill, done = np.zeros_like(big), np.zeros(known.shape, np.float32)
for s in (14, 30, 70, 160, 380):
    w = cv2.GaussianBlur(dark, (0, 0), s)
    c = cv2.GaussianBlur(big * dark[..., None], (0, 0), s) / np.maximum(w, 1e-6)[..., None]
    a = np.clip(w * 5, 0, 1) * (1 - done)
    fill += c * a[..., None]
    done += a
fill /= np.maximum(done, 1e-3)[..., None]
soft = cv2.GaussianBlur(cv2.erode(known, np.ones((15, 15))), (0, 0), 5)[..., None]
full = np.clip(big * soft + fill * (1 - soft), 0, 255)


def view(cx, cy, side, size=1024):
    """Kaynak resim koordinatında ortası (cx, cy), kenarı side olan kare"""
    x, y, h = cx + PAD, cy + PAD, side / 2
    m = np.float32([[size / side, 0, -(x - h) * size / side], [0, size / side, -(y - h) * size / side]])
    im = cv2.warpAffine(full, m, (size, size), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    return Image.fromarray(im.astype(np.uint8))


def gold(cx, cy, side, size=1024):
    """Tek renk siluet: altın öğeler (hilal, cami, ses çizgileri)"""
    im = np.asarray(view(cx, cy, side, size)).astype(np.float32)
    warm = np.clip((im[..., 0] - im[..., 1] * 0.55 - 26) / 26, 0, 1) * (im[..., 0] > 52)
    m = cv2.morphologyEx((warm > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
    # Caminin gölgede kalan duvarı ve minarenin altı da siluete dahildir
    k = size / side
    for x0, y0, x1, y1 in ((431, 800, 741, 940), (342, 660, 432, 850)):
        p = [int((x0 - cx) * k + size / 2), int((y0 - cy) * k + size / 2), int((x1 - cx) * k + size / 2), int((y1 - cy) * k + size / 2)]
        cv2.rectangle(m, (p[0], p[1]), (p[2], p[3]), 1, -1)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > size * size * 0.00025]).astype(np.float32)
    a = np.clip(cv2.GaussianBlur(keep, (0, 0), 1.6), 0, 1)
    out = np.full((size, size, 4), 255, np.uint8)
    out[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(out)


def save(im, name):
    im.save(os.path.join(OUT, name), optimize=True)


if __name__ == '__main__':
    C = (606, 622)
    save(view(*C, 1090), 'icon.png')
    save(view(*C, 1660), 'android-icon-foreground.png')
    save(Image.new('RGB', (1024, 1024), (4, 26, 22)), 'android-icon-background.png')
    save(gold(*C, 1660), 'android-icon-monochrome.png')
    # Bildirim çubuğu: küçük alanda okunsun diye kenar payı az
    save(gold(*C, 1010).resize((256, 256), Image.LANCZOS), 'bildirim.png')
    # Uygulama içi işaret: başlıkta küçük simge, kartlarda zeminsiz hilal ve cami
    view(*C, 1010, 192).save(os.path.join(OUT, 'images', 'marka-simge.png'), optimize=True)
    im = np.asarray(view(*C, 1000, 640)).astype(np.float32)
    k = 640 / 1000
    a = np.clip((im[..., 0] - im[..., 1] * 0.55 - 14) / 24, 0, 1) * np.clip((im[..., 0] - 34) / 22, 0, 1)
    solid = cv2.morphologyEx((a > 0.45).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
    for x0, y0, x1, y1 in ((431, 800, 741, 935), (342, 660, 432, 850)):
        cv2.rectangle(solid, (int((x0 - C[0]) * k + 320), int((y0 - C[1]) * k + 320)), (int((x1 - C[0]) * k + 320), int((y1 - C[1]) * k + 320)), 1, -1)
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid)
    solid = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 90]).astype(np.float32)
    solid[:, 558:] = 0  # tepe çizgisi hilale bağlı kalmasın
    solid[380:470, 500:] *= cv2.erode(solid[380:470, 500:], np.ones((5, 5)))
    alpha = np.clip(cv2.GaussianBlur(solid, (0, 0), 1.1), 0, 1)
    im[alpha < 0.01] = 0
    Image.fromarray(np.dstack([im, alpha * 255]).astype(np.uint8)).save(os.path.join(OUT, 'images', 'marka-cami.png'), optimize=True)
    # Açılış: yuvarlak kesim, kenarı açılış zeminine karışır
    sp = np.dstack([np.asarray(view(*C, 1180, 512)), np.zeros((512, 512), np.uint8)])
    yy, xx = np.mgrid[0:512, 0:512]
    sp[..., 3] = (np.clip((254 - np.hypot(xx - 255.5, yy - 255.5)) / 26, 0, 1) * 255).astype(np.uint8)
    save(Image.fromarray(sp), 'splash-icon.png')
    save(view(*C, 1000, 48), 'favicon.png')
