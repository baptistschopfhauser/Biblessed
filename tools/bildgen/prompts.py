"""Claude schreibt pro Bibelvers einen Bild-Prompt (WEB-Text aus assets/bibles/webc).

  python prompts.py                 # Test: 10 Verse direkt -> prompts.jsonl
  python prompts.py --batch         # alle Verse als Batch (50 % Rabatt) -> batch_id.txt
  python prompts.py --collect       # fertigen Batch einsammeln -> prompts.jsonl
Benötigt: pip install anthropic ; ANTHROPIC_API_KEY (oder ant auth login)
"""
import argparse
import json
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
BIBLE = HERE.parents[1] / "assets/bibles/webc"
MODEL = "claude-haiku-5-5"  # günstigstes Modell (~3 $ im Batch für alle Verse); bei schwachen Prompts "claude-sonnet-5-5"

# Stil und Negativ-Prompt liegen im Code, nicht beim Modell: so bleibt die Serie einheitlich.
STYLE = ("hand-painted gouache illustration, visible brush strokes and paper texture, simplified stylized shapes, "
         "storybook art, soft glowing light, rich muted colors, not a photograph, "
         "vertical 9:16 composition, subject in the upper half, calm dark empty lower third, no text, no watermark")
NEGATIVE = ("photo, photograph, photorealistic, realistic, 3d render, hdr, lens flare, text, letters, watermark, "
            "human faces, deformed, bright lower third")

TEST = [("GEN", 1, 21), ("GEN", 2, 9), ("GEN", 9, 13), ("GEN", 11, 4), ("GEN", 15, 5),
        ("PSA", 23, 1), ("JOH", 3, 16), ("ISA", 40, 31),
        ("1CH", 1, 1), ("EXO", 20, 3)]  # die letzten zwei sind Stresstests: Genealogie, Gesetz

SYSTEM = """You write prompts for a text-to-image model. The image is the full-screen background behind a Bible verse in a reading app.

Rules:
- Describe ONE concrete, visually striking scene that captures the verse's meaning, in 25-45 English words.
- Put the subject in the upper half. Keep the lower third calm and dark (night sky, shadowed ground, deep water) so white text stays readable.
- Never include text, letters, or human faces. If people appear, only as small distant silhouettes or seen from behind.
- If the verse is abstract (genealogy, law, ritual, census, list), do not illustrate the words. Pick a symbolic, atmospheric scene that fits the book's theme (desert at dusk, temple light, scrolls and lamp, olive grove, starry road).
- Describe lighting and mood. Do not describe an art style; the style is added separately.

Answer with JSON only: {"prompt": "...", "mood": "one or two words"}"""


def verses(codes=None):
    """Alle (book, chapter, verse, text) aus den Bibel-JSONs; codes begrenzt die Bücher."""
    for f in sorted(BIBLE.glob("*.json")):
        if codes and f.stem not in codes:
            continue
        for c, chapter in enumerate(json.loads(f.read_text(encoding="utf-8")), 1):
            for v, text in enumerate(chapter, 1):
                if text.strip():
                    yield f.stem, c, v, text


def verse_text(book, c, v):
    return json.loads((BIBLE / f"{book}.json").read_text(encoding="utf-8"))[c - 1][v - 1]


def request(book, c, v, text):
    return dict(model=MODEL, max_tokens=4000, system=SYSTEM, output_config={"effort": "low"},
                messages=[{"role": "user", "content": f"{book} {c}:{v}\n{text}"}])


def parse(raw):
    d = json.loads(re.search(r"\{.*\}", raw, re.S).group(0))
    assert d["prompt"].strip(), "leerer Prompt"
    return d


def record(cid, text, d):
    return {"id": cid, "text": text, "prompt": f"{d['prompt']}, {STYLE}", "negative": NEGATIVE, "mood": d.get("mood", "")}


def cid_of(book, c, v):
    return f"{book}-{c}-{v}"


def main():
    import anthropic  # erst hier, damit die Selbsttests ohne SDK laufen

    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", action="store_true")
    ap.add_argument("--collect", action="store_true")
    args = ap.parse_args()
    client = anthropic.Anthropic()
    out, idfile = HERE / "prompts.jsonl", HERE / "batch_id.txt"

    if args.batch:
        reqs = [{"custom_id": cid_of(b, c, v), "params": request(b, c, v, t)} for b, c, v, t in verses()]
        batch = client.messages.batches.create(requests=reqs)  # Limit: 100.000 Requests / 256 MB
        idfile.write_text(batch.id)
        print(f"{len(reqs)} Requests, Batch {batch.id}. Später: python prompts.py --collect")
    elif args.collect:
        batch = client.messages.batches.retrieve(idfile.read_text().strip())
        if batch.processing_status != "ended":
            return print(f"Noch nicht fertig: {batch.processing_status}, offen: {batch.request_counts.processing}")
        failed = 0
        with out.open("w", encoding="utf-8") as f:
            for r in client.messages.batches.results(batch.id):  # Reihenfolge beliebig -> custom_id nutzen
                try:
                    assert r.result.type == "succeeded" and r.result.message.stop_reason == "end_turn"
                    b, c, v = r.custom_id.rsplit("-", 2)
                    raw = next(x.text for x in r.result.message.content if x.type == "text")
                    f.write(json.dumps(record(r.custom_id, verse_text(b, int(c), int(v)), parse(raw)), ensure_ascii=False) + "\n")
                except Exception as e:
                    failed += 1
                    print("Fehler", r.custom_id, type(e).__name__)
        print(f"fertig, {failed} Fehler (diese IDs in einem neuen Batch wiederholen)")
    else:
        with out.open("w", encoding="utf-8") as f:
            for b, c, v in TEST:
                t = verse_text(b, c, v)
                r = client.messages.create(**request(b, c, v, t))
                d = parse(next(x.text for x in r.content if x.type == "text"))
                f.write(json.dumps(record(cid_of(b, c, v), t, d), ensure_ascii=False) + "\n")
                print(f"{b} {c}:{v}: {d['prompt']}")


if __name__ == "__main__":
    main()
