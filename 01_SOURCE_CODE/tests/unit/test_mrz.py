import pytest

from app.checkin.mrz_check import check_digit, check_digits, parse_td3

LINE1 = "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<"
LINE2 = "L898902C36UTO7408122F1204159ZE184226B<<<<<10"


def test_icao_reference():
    result = parse_td3(LINE1, LINE2)
    assert result["all_checks_pass"] and len(result["checks"]) == 4
    assert result["letter_positions"] == [0, 7]
    assert result["fields"]["birth_date"] == "1974-08-12"
    assert check_digit("G12345678") == check_digit("612345678")
    assert result["human_review_required"]


@pytest.mark.parametrize(
    ("offset", "label"),
    [(9, "passport_number"), (19, "birth_date"), (27, "expiry_date"), (43, "composite")],
)
def test_invalid_check_digit(offset, label):
    changed = LINE2[:offset] + str((int(LINE2[offset]) + 1) % 10) + LINE2[offset + 1 :]
    checks = check_digits(changed)
    assert not checks[label]["valid"] and not checks["composite"]["valid"]


def test_reject_non_td3():
    with pytest.raises(ValueError):
        parse_td3(LINE1, LINE2[:-1])
    with pytest.raises(ValueError):
        check_digit("A$")


def test_unspecified_sex_matches_review_schema():
    result = parse_td3(LINE1, LINE2[:20] + "<" + LINE2[21:])
    assert result["fields"]["sex"] == "X" and result["all_checks_pass"]
