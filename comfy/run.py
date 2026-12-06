"""Paints one background per Bible verse with a local ComfyUI (SDXL) and saves it as <out>/<BOOK>/<ref>.webp.

    pip install pillow
    python run.py                      # all books, resumes where it stopped
    python run.py --books GEN,PSA      # only these books
    python run.py --limit 10           # quick test: 10 images

Needs ComfyUI running (default http://127.0.0.1:8188). Uses only the standard library plus Pillow.
"""
import argparse, io, json, sys, time, urllib.parse, urllib.request, uuid, zlib
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
STYLE = ("baroque oil painting, old master, chiaroscuro, warm golden light, deep shadows, "
         "visible brushstrokes, canvas texture, sacred atmosphere, dark calm lower third")
NEGATIVE = ("people, person, human, figure, face, hands, body, crowd, text, letters, words, watermark, logo, "
            "signature, frame, border, collage, split-screen, photo, photorealistic, 3d render, cartoon, anime, "
            "modern, blurry, lowres, deformed, duplicate")


def workflow(a, positive, seed):
    # Same nodes as the hand-built workflow; PreviewImage instead of SaveImage so ComfyUI's output folder stays empty.
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": a.ckpt}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["1", 1], "text": positive}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["1", 1], "text": NEGATIVE}},
        "4": {"class_type": "EmptyLatentImage", "inputs": {"width": a.width, "height": a.height, "batch_size": 1}},
        "5": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0],
              "latent_image": ["4", 0], "seed": seed, "steps": a.steps, "cfg": a.cfg,
              "sampler_name": "dpmpp_2m", "scheduler": "karras", "denoise": 1.0}},
        "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "PreviewImage", "inputs": {"images": ["6", 0]}},
    }


def call(a, path, body=None):
    req = urllib.request.Request(a.server + path, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def paint(a, positive, seed):
    pid = json.loads(call(a, "/prompt", {"prompt": workflow(a, positive, seed), "client_id": a.client}))["prompt_id"]
    while True:
        h = json.loads(call(a, f"/history/{pid}")).get(pid)
        if h:
            if h.get("status", {}).get("status_str") == "error":
                raise RuntimeError(json.dumps(h["status"].get("messages", []))[:500])
            imgs = [i for o in h["outputs"].values() for i in o.get("images", [])]
            if imgs:
                q = urllib.parse.urlencode({k: imgs[0][k] for k in ("filename", "subfolder", "type")})
                return call(a, f"/view?{q}")
        time.sleep(0.5)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--server", default="http://127.0.0.1:8188")
    p.add_argument("--out", default=str(HERE / "bilder"))
    p.add_argument("--books", help="comma separated book codes, e.g. GEN,EXO")
    p.add_argument("--limit", type=int, help="stop after this many new images")
    p.add_argument("--ckpt", default="sd_xl_base_1.0.safetensors")
    p.add_argument("--width", type=int, default=768)   # SDXL's native 9:16 size; 1080x1920 makes double horizons
    p.add_argument("--height", type=int, default=1344)
    p.add_argument("--steps", type=int, default=25)
    p.add_argument("--cfg", type=float, default=6.5)
    a = p.parse_args()
    a.client = str(uuid.uuid4())

    files = sorted((HERE / "prompts").glob("*.jsonl"))
    if a.books:
        files = [f for f in files if f.stem in a.books.upper().split(",")]
    todo = []
    for f in files:
        for line in f.read_text(encoding="utf-8").splitlines():
            v = json.loads(line)
            dst = Path(a.out) / f.stem / f"{v['ref']}.webp"
            if not dst.exists():
                todo.append((v, dst))
    if a.limit:
        todo = todo[: a.limit]
    print(f"{len(todo)} images to paint", flush=True)

    t0, fails = time.time(), 0
    for n, (v, dst) in enumerate(todo, 1):
        seed = zlib.crc32(v["ref"].encode())  # fixed per verse: a re-run paints the same image
        try:
            png = paint(a, f"{v['scene']}, {STYLE}", seed)
        except Exception as e:  # keep going overnight; the verse is retried on the next run
            fails += 1
            print(f"FAILED {v['ref']}: {e}", flush=True)
            if fails >= 20 and fails == n:
                sys.exit("Every image fails - is ComfyUI running and the checkpoint name right?")
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        tmp = dst.with_suffix(".tmp")
        Image.open(io.BytesIO(png)).convert("RGB").save(tmp, "WEBP", quality=82)
        tmp.replace(dst)  # never leaves a half-written image that would be skipped next time
        per = (time.time() - t0) / n
        print(f"{n}/{len(todo)} {v['ref']}  {per:.1f}s/img  noch ~{(len(todo) - n) * per / 3600:.1f} h", flush=True)
    print(f"done, {fails} failed (run again to retry them)")


if __name__ == "__main__":
    main()
