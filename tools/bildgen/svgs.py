"""Claude erzeugt pro Bibelvers ein SVG-Hintergrundbild (9:16, Text liegt unten drüber).

  python svgs.py                       # Test: 10 Verse direkt -> out/svg/<stil>/ + index.html
  python svgs.py --batch               # alle Verse als Batch (50 % Rabatt)
  python svgs.py --collect             # Ergebnis einsammeln; ungültige IDs -> failed_svg.txt
  python svgs.py --batch --only failed_svg.txt   # nur die fehlgeschlagenen wiederholen
Optionen: --style papercut|stained_glass|geometric|lineart   --model claude-haiku-5-5|claude-sonnet-5-5|claude-opus-5-5
"""
import argparse
import pathlib
import re
import xml.etree.ElementTree as ET

from prompts import TEST, cid_of, verse_text, verses

HERE = pathlib.Path(__file__).resolve().parent
VIEWBOX = "0 0 1080 1920"
MAX_BYTES = 40_000
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "claude-sonnet-5-5": (2.0, 10.0), "claude-opus-5-5": (4.0, 20.0)}  # $/1M in/out

STYLES = {
    "papercut": "Layered paper-cut: 4-6 stacked organic silhouettes from background to foreground, flat fills, no strokes, depth only through overlap; a soft gradient for sky or glow is allowed.",
    "stained_glass": "Stained glass: thick near-black lead lines (#05080f, stroke-width 6-10) dividing the scene into 20-60 flat jewel-colored cells; a soft radial light gradient behind the focal point.",
    "geometric": "Minimal geometric: 5-12 large flat shapes (circles, arcs, bands), generous negative space, no outlines, one strong focal shape.",
    "lineart": "Monoline art: one 3px gold stroke (round caps), no fills except the background, on a deep night-blue background.",
}

SYSTEM = """You are an art director and SVG illustrator for a Bible reading app.
Given a Bible verse, create ONE full-screen vertical background illustration that expresses its meaning through a single clear visual metaphor.

STYLE (identical for every image in the series):
{style}

COMPOSITION:
- Put the subject and focal point in the upper 60% of the image. Keep the lower 35% calm and dark (deep blue or near-black, low contrast) because white verse text is placed over it.
- The focal point must stay readable at 120x180 px.
- If the verse is abstract (genealogy, law, ritual, census, list), do not illustrate the words: build a symbolic, atmospheric scene that fits the book (starry road, lamp and scrolls, olive grove, temple light, desert at dusk).
- People only as small faceless silhouettes.

HARD RULES:
- Output ONLY the SVG code. No markdown, no explanation.
- Root: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920">. First element: a background rect covering the full canvas.
- Allowed elements: svg, defs, g, path, circle, ellipse, rect, polygon, polyline, line, linearGradient, radialGradient, stop, clipPath.
- Forbidden: text, tspan, image, script, style, filter, foreignObject, external references, CSS, animation.
- Palette: only #0B1D3A #1F4E79 #C9A227 #F2E8CF #8C3B2E #3E7C59, plus near-black (#05080f) and white.
- At most 60 shapes."""

BAD = {"script", "style", "image", "foreignObject", "text", "tspan", "filter"}


def extract(text):
    m = re.search(r"<svg.*</svg>", text, re.S)
    return m.group(0) if m else None


def validate(svg):
    """'' wenn ok, sonst der Grund."""
    if len(svg.encode()) > MAX_BYTES:
        return "zu groß"
    try:
        root = ET.fromstring(svg)
    except ET.ParseError as e:
        return f"XML: {e}"
    for el in root.iter():
        if el.tag.split("}")[-1] in BAD or any("href" in k for k in el.attrib):
            return f"verboten: {el.tag}"
    return "" if root.get("viewBox") == VIEWBOX else "viewBox"


def request(model, style, book, c, v, text):
    return dict(model=model, max_tokens=16000, output_config={"effort": "medium"},
                system=SYSTEM.format(style=STYLES[style]),
                messages=[{"role": "user", "content": f"{book} {c}:{v}\n{text}"}])


def svg_of(message):
    """SVG aus einer Antwort oder ValueError."""
    if message.stop_reason != "end_turn":
        raise ValueError(message.stop_reason)
    svg = extract("".join(b.text for b in message.content if b.type == "text"))
    if not svg:
        raise ValueError("kein <svg>")
    if bad := validate(svg):
        raise ValueError(bad)
    return svg


def main():
    import anthropic

    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", action="store_true")
    ap.add_argument("--collect", action="store_true")
    ap.add_argument("--only", help="Datei mit IDs (eine pro Zeile), z. B. failed_svg.txt")
    ap.add_argument("--style", default="papercut", choices=STYLES)
    ap.add_argument("--model", default="claude-haiku-5-5", choices=PRICES)
    a = ap.parse_args()
    client = anthropic.Anthropic()
    out = HERE / "out" / "svg" / a.style
    out.mkdir(parents=True, exist_ok=True)
    idfile = HERE / "batch_svg_id.txt"

    if a.batch:
        only = set(pathlib.Path(a.only).read_text().split()) if a.only else None
        reqs = [{"custom_id": cid_of(b, c, v), "params": request(a.model, a.style, b, c, v, t)}
                for b, c, v, t in verses() if not only or cid_of(b, c, v) in only]
        batch = client.messages.batches.create(requests=reqs)
        idfile.write_text(batch.id)
        print(f"{len(reqs)} Requests, Batch {batch.id}. Später: python svgs.py --collect --style {a.style}")
    elif a.collect:
        batch = client.messages.batches.retrieve(idfile.read_text().strip())
        if batch.processing_status != "ended":
            return print(f"Noch nicht fertig: {batch.processing_status}, offen: {batch.request_counts.processing}")
        failed = []
        for r in client.messages.batches.results(batch.id):  # Reihenfolge beliebig -> custom_id
            try:
                assert r.result.type == "succeeded", r.result.type
                (out / f"{r.custom_id}.svg").write_text(svg_of(r.result.message), encoding="utf-8")
            except (ValueError, AssertionError) as e:
                failed.append(r.custom_id)
                print("Fehler", r.custom_id, e)
        (HERE / "failed_svg.txt").write_text("\n".join(failed))
        print(f"fertig, {len(failed)} ungültig -> failed_svg.txt (mit --batch --only wiederholen)")
    else:
        pin, pout = PRICES[a.model]
        cells = []
        for b, c, v in TEST:
            r = client.messages.create(**request(a.model, a.style, b, c, v, verse_text(b, c, v)))
            cost = (r.usage.input_tokens * pin + r.usage.output_tokens * pout) / 1e6
            try:
                (out / f"{cid_of(b, c, v)}.svg").write_text(svg_of(r), encoding="utf-8")
                note = "ok"
            except ValueError as e:
                note = f"FEHLER {e}"
            print(f"{b} {c}:{v} {note} out={r.usage.output_tokens} tok ${cost:.4f} (Batch x31.000 ~ ${cost * 35379 / 2:,.0f})")
            cells.append(f"<div style='display:inline-block;margin:6px;color:#eee'><img src='{cid_of(b, c, v)}.svg' height=480><br>{b} {c}:{v} {note}</div>")
        (out / "index.html").write_text("<body style='background:#111;font-family:sans-serif'>" + "".join(cells))
        print("Ansehen:", out / "index.html")


if __name__ == "__main__":
    main()
