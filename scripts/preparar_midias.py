#!/usr/bin/env python3
"""
Prepara as mídias originais da T&C para o site.

Uso:
  python3 scripts/preparar_midias.py <pasta_fotos> <pasta_videos>

REGRA: vídeos são vídeos, fotografias são fotografias, artes são artes.
Este script NUNCA extrai quadros, capas ou miniaturas de arquivos de vídeo.

- Fotos  -> assets/fotos/<evento>/  versões responsivas (480 / 960 / original), JPEG progressivo.
            As fotos da Seleção Pharmapele vieram com a faixa do Instagram gravada embaixo;
            a faixa é removida por recorte. Nenhum outro tratamento.
- Vídeos -> assets/videos/<evento>/  apenas remux sem recompressão (-c copy -movflags +faststart),
            para a reprodução começar antes do download completo. Imagem e som idênticos.
- Identidade -> assets/identidade/  assinatura T&C recortada do selo que aparece na faixa
            do Instagram de uma FOTOGRAFIA (fonte estática), com contorno suavizado.
Arquivos duplicados ("... - Copia.jpg") são ignorados.
"""
import os, sys, glob, json, subprocess
from PIL import Image, ImageFilter, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS = os.path.join(ROOT, "assets", "fotos")
VIDEOS = os.path.join(ROOT, "assets", "videos")
IDENT = os.path.join(ROOT, "assets", "identidade")

# id (trecho do nome original) -> (evento, recorte inferior em fração)
MAPA_FOTOS = {
    "569810158": ("multiverso-verisure-2025", 0),
    "569656212": ("multiverso-verisure-2025", 0),
    "572602107": ("multiverso-verisure-2025", 0),
    "571804588": ("multiverso-verisure-2025", 0),
    "716885932": ("selecao-pharmapele-2026", 0.185),
    "716722789": ("selecao-pharmapele-2026", 0.185),
    "715870753": ("selecao-pharmapele-2026", 0.185),
    "576527816": ("conexao-fuiali-3a-edicao", 0),
    "580649572": ("conexao-fuiali-3a-edicao", 0),
    "580729848": ("conexao-fuiali-3a-edicao", 0),
}
# trecho do nome -> (subpasta em assets/videos, nome do arquivo)
MAPA_VIDEOS = {
    "AQO7QTwn": ("congresso-apaes-pe-3", "apaes-pe-01"),
    "AQO8_P2p": ("corrida-pink-2026-granado", "corrida-pink-01"),
    "AQNIaBb4": ("evento-nao-identificado-a", "video-01"),
    "AQO3bg3n": ("institucional", "bastidores"),
}
# foto com o selo T&C na faixa do Instagram, e a caixa da assinatura dentro do selo
FONTE_LOGO = ("716722789", (97, 1124, 187, 1176))
SIZES = (480, 960, 1440)


def fotos(src):
    manifest = {}
    for path in sorted(glob.glob(os.path.join(src, "*.jpg"))):
        if "Copia" in os.path.basename(path):
            continue
        key = next((k for k in MAPA_FOTOS if k in path), None)
        if not key:
            print("ignorado (sem mapeamento):", path)
            continue
        ev, crop = MAPA_FOTOS[key]
        out = os.path.join(FOTOS, ev)
        os.makedirs(out, exist_ok=True)
        im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        if key == FONTE_LOGO[0]:
            logo(im)
        if crop:
            im = im.crop((0, 0, im.width, round(im.height * (1 - crop))))
        avg = im.resize((1, 1), Image.BOX).getpixel((0, 0))
        name = f"{ev[:3]}-{key}"
        larguras = [w for w in SIZES if w < im.width] + [im.width]
        for w in larguras:
            r = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(os.path.join(out, f"{name}-{w}.jpg"), quality=82, progressive=True, optimize=True)
        manifest.setdefault(ev, []).append({"arquivo": name, "w": im.width, "h": im.height, "larguras": larguras, "cor": "#%02x%02x%02x" % avg})
        print("foto", ev, name, im.size)
    return manifest


def videos(src):
    manifest = {}
    for path in sorted(glob.glob(os.path.join(src, "*.mp4"))):
        key = next((k for k in MAPA_VIDEOS if k in path), None)
        if not key:
            continue
        pasta, name = MAPA_VIDEOS[key]
        out = os.path.join(VIDEOS, pasta)
        os.makedirs(out, exist_ok=True)
        mp4 = os.path.join(out, name + ".mp4")
        subprocess.run(["ffmpeg", "-y", "-i", path, "-c", "copy", "-movflags", "+faststart", mp4],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                                   "stream=width,height:format=duration", "-of", "json", mp4]))
        st = info["streams"][0]
        manifest[name] = {"w": st["width"], "h": st["height"], "duracao": round(float(info["format"]["duration"]), 1)}
        print("video", pasta, name, manifest[name])
    return manifest


def logo(foto):
    """Assinatura T&C a partir do selo estático presente na faixa do Instagram da fotografia."""
    g = foto.convert("L").crop(FONTE_LOGO[1])
    K = 8
    g = g.resize((g.width * K, g.height * K), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    a = g.point(lambda v: max(0, min(255, (v - 140) * 255 // 40)))
    bb = a.point(lambda v: 255 if v > 30 else 0).getbbox()
    a = a.crop((bb[0] - 12, bb[1] - 12, bb[2] + 12, bb[3] + 12))
    os.makedirs(IDENT, exist_ok=True)
    for nome, cor in (("branca", (255, 255, 255)), ("azul", (10, 27, 61))):
        im = Image.new("RGBA", a.size, cor + (0,))
        im.putalpha(a)
        im.save(os.path.join(IDENT, f"tc-assinatura-{nome}.png"), optimize=True)
    print("identidade", a.size)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    m = {"fotos": fotos(sys.argv[1]), "videos": videos(sys.argv[2])}
    print(json.dumps(m, ensure_ascii=False)[:200], "...")
