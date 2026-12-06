# Vers-Bilder mit ComfyUI malen

`prompts/<BUCH>.jsonl` enthält für jeden Vers (35.931) eine eigene Bildbeschreibung.
`run.py` schickt sie nacheinander an dein lokales ComfyUI und speichert jedes Bild unter dem Namen des Verses:

```
comfy/bilder/GEN/GEN.1.1.webp
comfy/bilder/GEN/GEN.1.2.webp
...
comfy/bilder/REV/REV.22.21.webp
```

Der Dateiname ist genau die Versangabe, die die App benutzt. So ist jedes Bild automatisch seinem Vers zugeordnet.

## Einmalig einrichten

1. Python 3 installieren (falls nicht da) und `pip install pillow` ausführen.
2. Dieses Repo auf den PC holen (`git clone` oder als ZIP von GitHub).

## Starten

1. ComfyUI starten wie immer (Fenster offen lassen).
2. In einem Terminal im Ordner `comfy`:

```
python run.py --limit 10          # Test: 10 Bilder, dann schauen ob alles passt
python run.py                     # alles, läuft die ganze Nacht
python run.py --books GEN,EXO     # nur bestimmte Bücher
```

Abbrechen mit `Strg+C` ist jederzeit ok. Beim nächsten Start macht das Skript dort weiter, wo es aufgehört hat,
und überspringt fertige Bilder. Ein Fehler bei einem Vers stoppt die Nacht nicht, der Vers wird beim nächsten Lauf nachgeholt.

Das Skript zeigt laufend an, wie lange ein Bild dauert und wie viele Stunden noch fehlen.

## Einstellungen

| Option | Standard | Bedeutung |
|---|---|---|
| `--ckpt` | `sd_xl_base_1.0.safetensors` | Modell, genau wie im Load-Checkpoint-Feld |
| `--width` / `--height` | 768 / 1344 | SDXL-Format 9:16 (1080×1920 erzeugt oft doppelte Motive) |
| `--steps` | 25 | weniger = schneller, z. B. 8 mit einem SDXL-Lightning-Modell |
| `--cfg` | 6.5 | wie im KSampler |
| `--server` | `http://127.0.0.1:8188` | Adresse von ComfyUI |
| `--out` | `comfy/bilder` | Zielordner |

Jeder Vers hat einen festen Seed. Wird ein Bild gelöscht und neu gemalt, kommt dasselbe Bild heraus.
Ein einzelnes Bild neu malen lassen: Datei löschen, `run.py` erneut starten.

Stil (hinter jeder Beschreibung) und Negative Prompt stehen oben in `run.py`.
Die Bilder landen nicht im ComfyUI-Output-Ordner (Vorschau-Knoten statt Speichern), nur in `comfy/bilder`.

## Dauer

Rechne grob: Sekunden pro Bild × 35.931. Bei 15 s pro Bild sind das etwa 150 Stunden, also mehrere Nächte.
Am schnellsten geht es mit einem SDXL-Lightning- oder Turbo-Modell: `--ckpt <name> --steps` und `--cfg` dann so, wie es auf der Seite des Modells empfohlen wird.

Platz: etwa 100–200 KB pro Bild (WebP), zusammen ca. 4–7 GB.
