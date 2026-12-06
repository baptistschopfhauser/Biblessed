"""Lokale Bildgenerierung aus prompts.jsonl (RTX 3070, 8 GB VRAM).

  pip install torch diffusers transformers accelerate safetensors sentencepiece pillow
  python generate.py                                   # SDXL, ~832x1472
  python generate.py --model black-forest-labs/FLUX.1-schnell   # schärfer, aber langsam bei 8 GB
Ergebnis: out/<modell>/<id>.png (nativ) und .webp (1080x1920). Bereits vorhandene Bilder werden übersprungen.
"""
import argparse
import json
import pathlib
import zlib

import torch
from PIL import Image, ImageOps

HERE = pathlib.Path(__file__).resolve().parent

ap = argparse.ArgumentParser()
ap.add_argument("--model", default="stabilityai/stable-diffusion-xl-base-1.0")
ap.add_argument("--limit", type=int, default=0)
args = ap.parse_args()
flux = "flux" in args.model.lower()

if flux:
    from diffusers import FluxPipeline

    pipe = FluxPipeline.from_pretrained(args.model, torch_dtype=torch.bfloat16)
    pipe.enable_sequential_cpu_offload()  # 8 GB VRAM: langsam (Minuten pro Bild), aber läuft mit 64 GB RAM
    size, kw = (720, 1280), dict(num_inference_steps=4, guidance_scale=0.0, max_sequence_length=256)
else:
    from diffusers import StableDiffusionXLPipeline

    pipe = StableDiffusionXLPipeline.from_pretrained(args.model, torch_dtype=torch.float16, variant="fp16", use_safetensors=True)
    pipe.enable_model_cpu_offload()
    size, kw = (832, 1472), dict(num_inference_steps=30, guidance_scale=6.0)

out = HERE / "out" / args.model.split("/")[-1]
out.mkdir(parents=True, exist_ok=True)
rows = [json.loads(l) for l in (HERE / "prompts.jsonl").read_text(encoding="utf-8").splitlines()]
for row in rows[: args.limit or None]:
    png = out / f"{row['id']}.png"
    if png.exists():
        continue
    extra = {} if flux else {"negative_prompt": row["negative"]}  # FLUX kennt keinen Negativ-Prompt
    seed = zlib.crc32(row["id"].encode())  # gleicher Vers -> gleiches Bild, reproduzierbar
    img = pipe(row["prompt"], width=size[0], height=size[1], generator=torch.Generator("cpu").manual_seed(seed), **extra, **kw).images[0]
    img.save(png)
    # shortcut: einfaches Lanczos-Hochskalieren auf 1080x1920, später ggf. Real-ESRGAN für mehr Schärfe
    ImageOps.fit(img, (1080, 1920), Image.LANCZOS).save(png.with_suffix(".webp"), quality=88)
    print(row["id"], "ok")
