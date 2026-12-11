#!/usr/bin/env python3
# ============================================================
# BANNIÈRE DE /location-bateau : fabrique les copies optimisées des photos du jour.
#
# Pour chaque original (dossier « defilement », jamais modifié), deux cadrages
# faits à la main, puis deux tailles chacun + leur WebP, dans images/bandeau/ :
#   <nom>.jpg 2400×1350 et <nom>-800.jpg            (ordinateur, 16:9)
#   <nom>-portrait.jpg 1080×1920 et <nom>-portrait-720.jpg  (téléphone ≤ 700 px, 9:16)
# Le WebP est supprimé s'il ne pèse pas moins que le JPEG.
#
# Règles de cadrage retenues (déc. 2026) : le titre et le texte occupent la
# moitié gauche ; le logo blanc est vers 79 % de la largeur, à mi-hauteur.
# Ordinateur : bateau vers 45-58 % de la largeur et ~63 % de la hauteur (à
# hauteur du bouton : visible aussi sur tablette, à l'écart du paragraphe).
# Téléphone : bateau vers 62-72 % de la largeur et 53-58 % de la hauteur.
#
# Ajouter une photo : la mettre dans le dossier « defilement », ajouter sa ligne
# dans C (n° de prise de vue DJI → nom, cadrage ordinateur, cadrage téléphone,
# en pixels de l'original : x0, y0, largeur), lancer
#   python3 scripts/cadrer-bandeau.py <n°>
# puis ajouter la photo à la liste BANDEAU_LOCATION d'index.html.
# ============================================================
import io, sys, subprocess
from pathlib import Path
from PIL import Image, ImageCms
SRC = Path(__file__).resolve().parents[2] / "Photo " / "defilement"  # « Photo » finit par une espace
OUT = Path(__file__).resolve().parent.parent / "images" / "bandeau"
SRGB = ImageCms.createProfile("sRGB")
SRGB_ICC = ImageCms.ImageCmsProfile(SRGB).tobytes()
C = {
 "0083": ("calanque-esterel-bateau-mouillage",      (1032, 1382, 5734), (3021, 2156, 1379)),
 "0120": ("bateau-large-rochers-rouges-esterel",    (4892, 1043, 3300), (5387,    0, 2145)),
 "0124": ("bateau-eau-bleue-crique-esterel-vue-drone",  (1865, 5991, 2743), (2435, 5266, 1646)),
 "0130": ("rochers-rouges-eau-turquoise-esterel",   (   0,    0, 6554), (2700,    0, 2592)),
 "0132": ("rocher-rouge-mer-esterel-vue-drone",     (2048,    0, 6144), (2800,    0, 2592)),
 "0140": ("bateau-eau-turquoise-crique-esterel",    (1229,    0, 6372), (2672,    0, 2190)),
}
def en_srgb(im):
    """Tout en sRGB : certains originaux DJI sont en Display P3 (0124). Le WebP
    perdait ce profil et ses couleurs différaient alors de celles du JPEG."""
    icc = im.info.get("icc_profile")
    if not icc:
        return im.convert("RGB")  # sans profil : supposé sRGB ; CMJN ou gris passés en RVB
    return ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB, outputMode="RGB")

if not SRC.is_dir():
    sys.exit(f"Dossier des originaux introuvable : {SRC}")
demandes = sys.argv[1:] or list(C)
inconnus = [n for n in demandes if n not in C]
if inconnus:
    sys.exit(f"Pas de cadrage pour : {', '.join(inconnus)} (numéros sur 4 chiffres, ex. 0083 ; ajouter la ligne dans C)")
OUT.mkdir(exist_ok=True)
faits = set()
for f in sorted(SRC.glob("*.jpg")):
    num = f.name.split("_")[4] if f.name.count("_") >= 4 else None
    if num not in demandes: continue
    slug, (dx, dy, dw), (mx, my, mw) = C[num]
    im = en_srgb(Image.open(f))
    W, H = im.size
    def box(x, y, w, r):
        h = round(w * r); assert x >= 0 and y >= 0 and x + w <= W and y + h <= H, (num, x, y, w, h, W, H)
        return im.crop((x, y, x + w, y + h))
    for name, crop, sizes in (
        (slug, box(dx, dy, dw, 9/16), [("", (2400, 1350)), ("-800", (800, 450))]),
        (slug + "-portrait", box(mx, my, mw, 16/9), [("", (1080, 1920)), ("-720", (720, 1280))]),
    ):
        for suf, size in sizes:
            p = OUT / f"{name}{suf}.jpg"
            crop.resize(size, Image.LANCZOS).save(p, "JPEG", quality=78, optimize=True, progressive=True, icc_profile=SRGB_ICC)
            w = Path(str(p) + ".webp")
            subprocess.run(["cwebp", "-quiet", "-q", "80", "-metadata", "icc", str(p), "-o", str(w)], check=True)
            if w.stat().st_size >= p.stat().st_size: w.unlink()  # WebP inutile s'il n'allège pas
    faits.add(num)
    print(num, slug)
manquants = [n for n in demandes if n not in faits]
if manquants:
    sys.exit(f"Original introuvable dans {SRC} pour : {', '.join(manquants)}")
