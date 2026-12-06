"""Offline-Selbsttest: python test_svgs.py"""
import svgs as s

ok = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><rect width="1080" height="1920"/></svg>'
assert s.validate(ok) == ""
assert s.validate(ok.replace("<rect", "<script")).startswith("verboten")
assert s.validate(ok.replace("1080 1920", "1024 1024")) == "viewBox"
assert s.validate(ok.replace("</svg>", "<unclosed></svg>")).startswith("XML")
assert s.validate(ok.replace("<rect", '<use href="x"')).startswith("verboten")
assert s.validate(ok + " " * 50_000) == "zu groß"
assert s.extract("Hier:\n```svg\n" + ok + "\n```") == ok and s.extract("nix") is None


class M:  # minimale Fake-Antwort
    def __init__(self, text, stop="end_turn"):
        self.stop_reason, self.content = stop, [type("B", (), {"type": "text", "text": text})()]


assert s.svg_of(M(ok)) == ok
for bad in (M(ok, "max_tokens"), M("kein svg"), M(ok.replace("<rect", "<image"))):
    try:
        s.svg_of(bad)
        raise SystemExit("hätte scheitern müssen")
    except ValueError:
        pass
assert "Palette" in s.SYSTEM.format(style=s.STYLES["papercut"])
print("ok")
