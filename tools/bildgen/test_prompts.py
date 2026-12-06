"""Offline-Selbsttest ohne API und GPU: python test_prompts.py"""
import prompts as p

assert p.verse_text("GEN", 1, 3).startswith("God said"), p.verse_text("GEN", 1, 3)
assert all(p.verse_text(*t) for t in p.TEST)
d = p.parse('Hier: {"prompt": "A lamp in a dark temple", "mood": "calm"} Ende')
r = p.record("GEN-1-3", "x", d)
assert r["prompt"].startswith("A lamp") and "no text" in r["prompt"] and r["mood"] == "calm"
try:
    p.parse('{"prompt": " "}')
    raise SystemExit("leerer Prompt hätte scheitern müssen")
except AssertionError:
    pass
n = sum(1 for _ in p.verses())
assert 34000 < n < 37000, n
assert all(len(p.cid_of(b, c, v)) <= 64 for b, c, v, _ in p.verses())
print("ok,", n, "Verse")
