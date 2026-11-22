#!/usr/bin/env python3
"""
Gera os QR codes usados na apresentação/PDF a partir de assets/js/dados.js.

  python3 scripts/gerar_qr.py

- Com "siteUrl" preenchido: um QR por vídeo/motion (abre o player no site)
  e um para o contato.
- Com "siteUrl" vazio: os QR apontam para o Instagram oficial.
Requer: pip install segno
"""
import os, re
import segno

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, "assets", "js", "dados.js"), encoding="utf-8").read()
src_sem_coment = re.sub(r"/\*.*?\*/", "", src, flags=re.S)

def campo(nome):
    m = re.search(nome + r'\s*:\s*"([^"]*)"', src_sem_coment)
    return m.group(1) if m else ""

site = campo("siteUrl").rstrip("/")
ig = "https://www.instagram.com/%s/" % (campo("instagram") or "teloeseciaoficial")
wa = campo("whatsapp")

def bloco(nome):
    m = re.search(nome + r"\s*:\s*\[([^\]]*)\]", src_sem_coment)
    return re.findall(r'id:\s*"([^"]+)"', m.group(1)) if m else []

out = os.path.join(ROOT, "assets", "qr")
os.makedirs(out, exist_ok=True)

def salvar(nome, url):
    segno.make(url, error="m").save(os.path.join(out, nome + ".svg"), scale=4, border=1, dark="#060d1d")
    print(nome, "->", url)

salvar("instagram", ig)
if wa:
    salvar("whatsapp", "https://wa.me/" + wa)
for tipo, rota in (("videos", "video"), ("motions", "motion")):
    for i in bloco(tipo):
        salvar(i, "%s/#%s/%s" % (site, rota, i) if site else ig)
