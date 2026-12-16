"""Generate fictional text strips only. No ID photograph, state seal or passport layout."""

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from app.checkin.mrz_check import check_digit

ROOT = Path(__file__).resolve().parent
EXAMPLES = [
    ("ERIKSSON<<ANNA<MARIA", "L898902C3", "740812", "F", "320415"),
    ("SAMPLE<<BLUE", "G12345678", "990307", "M", "310202"),
    ("EXAMPLE<<TEST", "T60001234", "800901", "F", "330601"),
]


def checked(text):
    return text + str(check_digit(text))


def generate(path):
    font = ImageFont.truetype(path, 36)
    manifest = []
    for i, (name, document, birth, sex, expiry) in enumerate(EXAMPLES, 1):
        first = ("P<UTO" + name).ljust(44, "<")
        second = (
            checked(document)
            + "UTO"
            + checked(birth)
            + sex
            + checked(expiry)
            + checked("12345678901234")
        )
        second += str(check_digit(second[:10] + second[13:20] + second[21:]))
        filename = f"synthetic-{i}.png"
        image = Image.new("RGB", (1280, 736), "white")
        d = ImageDraw.Draw(image)
        d.text((58, 50), "SYNTHETIC TEST / NOT VALID", fill="gray", font=font)
        for j, line in enumerate([first, second]):
            for k, c in enumerate(line):
                d.text((68 + 26 * k, 595 + 59 * j), c, font=font, fill="black", anchor="mm")
        image.save(ROOT / filename)
        manifest.append(dict(image=filename, line1=first, line2=second))
    (ROOT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    import sys

    generate(sys.argv[1])
