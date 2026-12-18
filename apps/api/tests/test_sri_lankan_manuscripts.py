"""British Library EAP1260. See docs/calculations/sri-lankan-manuscripts.md."""
import pytest
from fastapi.testclient import TestClient

from app.core import rate_limit
from app.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolate_request_counts(monkeypatch):
    monkeypatch.setattr(rate_limit, "_hits", {})


def calculate(date, time, lat, lon, route="birth-nakshatra/resolve"):
    response = client.post(f"/api/v1/{route}", json={
        "birth_date": date, "birth_time": time, "iana_tz": "Asia/Colombo",
        "latitude": lat, "longitude": lon, "location_name": "Public reference",
    })
    assert response.status_code == 200, response.text
    return response.json()


def test_eap1260_72_6():
    instant = ("2001-11-06", "08:41:00", 7.58, 81.75)
    result = calculate(*instant)
    assert result["location"]["utc_offset_minutes"] == 360
    assert result["nakshatra"]["key"] == "ardra"
    assert result["moon_rashi"]["key"] == "mithuna"
    # Engine behavior only. The leaf appears to indicate Sagittarius (9).
    for time in ("08:41:00", "09:11:00"):
        chart = calculate(instant[0], time, *instant[2:], route="birth-chart/rasi")
        assert chart["ascendant_rashi_index"] == 8


def test_eap1260_52_1():
    chart = calculate("1975-09-21", "15:00:00", 7.7, 81.7, "birth-chart/rasi")
    signs = {p["key"]: p["rashi_index"] for p in chart["placements"]}
    # Tentative right column reading, canvas 1.
    assert signs["saturn"] == 4
    assert signs["venus"] == 5
    assert signs["sun"] == signs["mercury"] == 6


@pytest.mark.parametrize("date,lat,lon,stars,sign", [
    ("1927-03-27", 9.77, 80.02, {20, 21}, 9),
    ("1952-01-29", 7.7, 81.7, {24, 25}, 11),
])
def test_date_only_engine_ranges(date, lat, lon, stars, sign):
    # Sampling only. No inferred time or claim that the manuscript agrees.
    times = [f"{hour:02}:00:00" for hour in range(24)] + ["23:59:59"]
    samples = [calculate(date, t, lat, lon) for t in times]
    assert {s["nakshatra"]["index"] for s in samples} == stars
    assert {s["moon_rashi"]["index"] for s in samples} == {sign}
