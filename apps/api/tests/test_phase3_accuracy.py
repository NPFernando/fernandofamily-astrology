"""Independent anchors and cross-feature checks. See docs/calculations/accuracy.md."""
from datetime import date, datetime, time
from itertools import pairwise
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from app.core import rate_limit
from app.main import app
from app.modules.pancha_pakshi.calculator import birth_offset_hours
from app.modules.panchanga.poya_calendar import published_poya

client = TestClient(app)
COLOMBO = {"location_name": "Colombo", "latitude": 6.9271, "longitude": 79.8612, "iana_tz": "Asia/Colombo"}
TARGET = {"method": "birth_datetime", "target_date": "2026-01-25", "target_time": "12:00:00"}


def setup_function():
    rate_limit._hits.clear()


def post(route, body):
    response = client.post("/api/v1/" + route, json=body)
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.parametrize("day,clock,offset", [
    ("1905-12-31", "12:00", 19172 / 3600),
    ("1945-10-16", "00:30", 6.5),
    ("1945-10-16", "02:00", 5.5),
    ("1996-05-24", "23:59", 5.5),
    ("1996-05-25", "01:00", 6.5),
    ("1996-10-26", "00:30", 6),
    ("2006-04-15", "00:30", 5.5),
])
def test_colombo_history(day, clock, offset):
    assert birth_offset_hours(date.fromisoformat(day), time.fromisoformat(clock), ZoneInfo("Asia/Colombo")) == offset


@pytest.mark.parametrize("day,reason", [
    ("1996-05-25", "nonexistent_birth_time"),
    ("1996-10-26", "ambiguous_birth_time"),
    ("2006-04-15", "ambiguous_birth_time"),
])
def test_unresolvable_times_are_not_silently_shifted(day, reason):
    birth = dict(COLOMBO, birth_date=day, birth_time="00:15:00")
    valid = dict(birth, birth_time="12:00:00")
    for route, body in [
        ("birth-chart/rasi", birth), ("divisional-charts/navamsa", birth),
        ("birth-nakshatra/resolve", birth), ("dasha/mahadasha", birth),
        ("porondam/match", {"bride": valid, "groom": birth}),
        ("pancha-pakshi/schedule", dict(birth, **TARGET)),
    ]:
        result = client.post("/api/v1/" + route, json=body)
        assert result.status_code == 422, route
        assert result.json() == {"error": "invalid_input", "message": reason}


@pytest.mark.parametrize("day,clock,ayanamsa,ascendant,positions,bird,lord", [
    ("2000-01-01", "06:00", 23.857, 267.073,
     [279.85904, 217.29339, 327.57606, 271.11144, 25.23425, 240.96086, 40.40632], "crow", "rahu"),
    ("1990-01-15", "03:00", 23.718, 245.643,
     [294.46314, 159.89868, 259.47919, 281.80645, 93.43720, 301.04339, 287.24319], "cock", "venus"),
    ("2026-12-18", "05:30", 24.234, None,
     [266.06291, 5.07618, 157.27550, 257.87097, 146.98373, 220.37281, 7.97336], "peacock", "saturn"),
])
def test_cross_feature_birth_reference(day, clock, ayanamsa, ascendant, positions, bird, lord):
    birth = dict(COLOMBO, birth_date=day, birth_time=clock + ":00")
    chart = post("birth-chart/rasi", birth)
    navamsa = post("divisional-charts/navamsa", birth)
    d1 = {item["key"]: item for item in chart["placements"]}
    d9 = {item["key"]: item for item in navamsa["placements"]}
    for key, tropical in zip(("sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"), positions, strict=True):
        expected = (tropical - ayanamsa) % 360
        actual = (d1[key]["rashi_index"] - 1) * 30 + d1[key]["degrees"]
        assert abs((actual - expected + 180) % 360 - 180) < 0.04, key
        assert d9[key]["rashi_index"] == int(expected * 9 / 30) % 12 + 1
    if ascendant is not None:
        actual = (chart["ascendant_rashi_index"] - 1) * 30 + chart["ascendant_degrees"]
        assert actual == pytest.approx(ascendant - ayanamsa, abs=0.04)
    moon = (positions[1] - ayanamsa) % 360
    identity = post("birth-nakshatra/resolve", birth)
    assert identity["nakshatra"]["index"] == int(moon * 27 / 360) + 1
    assert identity["nakshatra"]["pada"] == int(moon * 108 / 360) % 4 + 1
    assert identity["moon_rashi"]["index"] == d1["moon"]["rashi_index"]
    assert identity["paksha"] == ("waxing" if (positions[1] - positions[0]) % 360 < 180 else "waning")
    schedule = post("pancha-pakshi/schedule", dict(birth, **TARGET))
    assert identity["birth_bird"] == schedule["birth_bird"] == bird
    periods = post("dasha/mahadasha", birth)["periods"]
    assert periods[0]["key"] == lord
    assert periods[0]["start_date"] <= day < periods[0]["end_date"]
    assert sum(p["duration_years"] for p in periods) == 120
    sub = [a for p in periods for a in p["antardashas"]]
    assert len(sub) == 81
    assert all(a["end_date"] == b["start_date"] for a, b in pairwise(sub))


def test_moon_sign_near_ingress_in_porondam():
    # 01:00 UT, tropical longitude 82.38198, Lahiri Moon still in Taurus.
    a = dict(COLOMBO, birth_date="2026-01-02", birth_time="06:30:00")
    b = dict(a, birth_time="10:00:00")
    match = post("porondam/match", {"bride": a, "groom": b})
    for party, birth, sign in [("bride", a, 2), ("groom", b, 3)]:
        identity = post("birth-nakshatra/resolve", birth)
        assert match[party]["rashi_index"] == identity["moon_rashi"]["index"] == sign
        assert match[party]["nakshatra_index"] == identity["nakshatra"]["index"]
    result = match["result"]
    assert result["checked_count"] == len(result["matches"]) == 7
    assert result["passed_count"] == sum(m["passed"] for m in result["matches"])


def test_waxing_sunday_vulture_table():
    body = dict(COLOMBO, **TARGET)
    body.update(method="bird", bird="vulture")
    schedule = post("pancha-pakshi/schedule", body)
    majors = schedule["major_periods"]
    assert schedule["paksha"] == "waxing"
    assert schedule["padu_pakshi"] == "owl"
    assert schedule["bharana_pakshi"] == "vulture"
    activities = ["eating", "walking", "ruling", "sleeping", "dying"]
    assert [m["main_activity"] for m in majors[:5]] == activities
    first = majors[0]["sub_periods"]
    assert [s["sub_activity"] for s in first] == activities
    assert [s["sub_bird"] for s in first] == ["vulture", "owl", "crow", "cock", "peacock"]
    total = sum(s["duration_seconds"] for s in first)
    # Pinned PyJHora proportions. Narasimhan agrees on bird/activity order
    # but gives 30, 36, 48, 18, 12. Keep the two traditions explicit.
    for s, minutes in zip(first, [30, 30, 24, 24, 36], strict=True):
        assert s["duration_seconds"] == pytest.approx(total * minutes / 144, abs=2)


@pytest.mark.parametrize("day,segment", list(enumerate([2, 7, 5, 6, 4, 3, 8], 5)))
def test_sunrise_elements_and_weekday_rahu(day, segment):
    body = post("panchanga/daily", dict(COLOMBO, date=f"2026-01-{day:02}"))
    rise, setting = (datetime.fromisoformat(body[k]) for k in ("sunrise", "sunset"))
    eighth = (setting - rise) / 8
    for key, factor in [("starts_at", segment - 1), ("ends_at", segment)]:
        instant = datetime.fromisoformat(body["kalams"]["rahu"][key])
        assert abs((instant - rise - factor * eighth).total_seconds()) < 3
    stars = body["nakshatra"]
    assert datetime.fromisoformat(stars[0]["starts_at"]) <= rise < datetime.fromisoformat(stars[0]["ends_at"])
    for first, second in pairwise(stars):
        assert first["ends_at"] == second["starts_at"]
        assert second["pada"] == 1
        assert second["index"] == first["index"] % 27 + 1
    if day == 7:
        assert (stars[0]["key"], stars[0]["pada"], body["tithi"][0]["index"]) == ("magha", 4, 19)


def test_published_poya_and_next_day():
    for month, day in enumerate([22, 20, 22, 20, 19, 18, 18, 16, 15, 15, 13, 13], 1):
        target = date(2027, month, day)
        assert published_poya(target)[0] == target
    assert published_poya(date(2027, 12, 14)) is None
    for target, key in [("2023-07-03", "adhi-esala"), ("2023-08-01", "esala"), ("2026-05-30", "vesak")]:
        body = post("panchanga/daily", dict(COLOMBO, date=target))
        assert body["poya"]["month_key"] == body["next_poya"]["month_key"] == body["sinhala_month"]["key"] == key
