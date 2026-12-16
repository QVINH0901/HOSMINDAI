"""ICAO Doc 9303 TD3. All character offsets are zero-based."""

import re
from datetime import date

VALUES = {c: i for i, c in enumerate("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ")}
VALUES["<"] = 0
WEIGHTS = (7, 3, 1)


def check_digit(text: str) -> int:
    if not text or any(c not in VALUES for c in text):
        raise ValueError("MRZ chỉ gồm A-Z, 0-9 và <")
    return sum(VALUES[c] * WEIGHTS[i % 3] for i, c in enumerate(text)) % 10


def check_digits(line2: str) -> dict:
    if not re.fullmatch("[A-Z0-9<]{44}", line2):
        raise ValueError("Dòng 2 TD3 phải có 44 ký tự MRZ")
    # The composite is a single continuous sequence, including optional data and its digit.
    fields = {
        "passport_number": (line2[0:9], 9),
        "birth_date": (line2[13:19], 19),
        "expiry_date": (line2[21:27], 27),
        "composite": (line2[:10] + line2[13:20] + line2[21:43], 43),
    }
    result = {}
    for key, (text, pos) in fields.items():
        expected = str(check_digit(text))
        result[key] = {
            "expected": expected,
            "actual": line2[pos],
            "index": pos,
            "valid": line2[pos] == expected,
        }
    return result


def iso_date(value, birth):
    if not value.isdigit():
        return None
    today = date.today()
    y, m, d = int(value[:2]), int(value[2:4]), int(value[4:6])
    year = 2000 + y
    if (birth and (year, m, d) > (today.year, today.month, today.day)) or (
        not birth and year > today.year + 50
    ):
        year -= 100
    try:
        return date(year, m, d).isoformat()
    except ValueError:
        return None


def parse_td3(line1: str, line2: str) -> dict:
    line1, line2 = line1.strip().upper(), line2.strip().upper()
    if not re.fullmatch("P[A-Z0-9<]{43}", line1):
        raise ValueError("Cần hộ chiếu TD3, hai dòng 44 ký tự")
    checks = check_digits(line2)
    number = line2[:9].rstrip("<")
    fields = dict(
        full_name=" ".join(line1[5:].replace("<", " ").split()),
        passport_number=number,
        nationality=line2[10:13],
        birth_date=iso_date(line2[13:19], True),
        sex=line2[20],
        expiry_date=iso_date(line2[21:27], False),
    )
    bad = [k for k, v in checks.items() if not v["valid"]]
    review = [k for k, v in fields.items() if not v]
    if not re.fullmatch("[A-Z]{3}", fields["nationality"]):
        review.append("nationality")
    if fields["sex"] == "<":
        fields["sex"] = "X"
    elif fields["sex"] not in ("M", "F"):
        review.append("sex")
    if "<" in number or line2[9] == "<":
        review.append("passport_number")
    return dict(
        fields=fields,
        checks=checks,
        all_checks_pass=not bad,
        letter_positions=[i for i, c in enumerate(number) if c.isalpha()],
        review_fields=sorted(set(bad + review)),
        human_review_required=True,
    )
