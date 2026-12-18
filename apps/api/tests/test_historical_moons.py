"""Published geocentric Moon positions, not engine-generated expectations."""
import csv
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core import rate_limit
from app.main import app
from app.modules.pancha_pakshi import adapter

with (Path(__file__).parent / "fixtures/historical_moons.csv").open(encoding="utf-8") as file:
    CHARTS = list(csv.DictReader(file))

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpion", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
]
STARS = [
    "Ashvini", "Bharani", "Krittika", "Rohini", "Mrigasira", "Ardra",
    "Punarvasu", "Pashyami", "Ashlesha", "Magha", "Purvaphalgini", "Uttaraphal",
    "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
    "Mula", "Purvashadha", "Uttarashadha", "Sravana", "Dhanishta", "Satabhisa",
    "Purvabhadra", "Uttarabhadra", "Revati",
]
client = TestClient(app)


def reference(row):
    degrees, minutes, seconds = map(int, row["dms"].split("-"))
    assert 0 <= degrees < 30 and 0 <= minutes < 60 and 0 <= seconds < 60
    sign = SIGNS.index(row["moon_sign"])
    arc = (sign * 30 + degrees) * 3600 + minutes * 60 + seconds
    quarter = arc // 12000
    assert STARS[quarter // 4] == row["nakshatra"]
    assert quarter % 4 + 1 == int(row["pada"])
    return arc, quarter // 4 + 1, quarter % 4 + 1, sign + 1


def test_reference_coverage():
    assert len(CHARTS) == len({row["source_slug"] for row in CHARTS}) == 100
    assert len({(r["date"], r["time"], r["latitude"], r["longitude"]) for r in CHARTS}) == 100
    counts = Counter(reference(r)[1] for r in CHARTS)
    assert set(counts) == set(range(1, 28))
    assert min(counts.values()) >= 2


def request_for(row, local=False):
    moment = datetime.fromisoformat(row["date"] + "T" + row["time"])
    if not local:
        moment -= timedelta(minutes=int(row["offset_minutes"]))
    return {
        "birth_date": str(moment.date()), "birth_time": str(moment.time()),
        "location_name": "Reference", "iana_tz": "Asia/Colombo" if local else "UTC",
        "latitude": float(row["latitude"]), "longitude": float(row["longitude"]),
    }


def post(route, body):
    response = client.post("/api/v1/" + route, json=body)
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.parametrize("row", CHARTS, ids=lambda r: r["source_slug"])
def test_published_moon(row):
    rate_limit._hits.clear()
    arc, star, pada, sign = reference(row)
    body = request_for(row)
    result = post("birth-nakshatra/resolve", body)
    assert result["nakshatra"]["index"] == star
    assert result["nakshatra"]["pada"] == pada
    assert result["moon_rashi"]["index"] == sign
    chart = post("birth-chart/rasi", body)
    moon = next(p for p in chart["placements"] if p["key"] == "moon")
    assert moon["rashi_index"] == sign
    longitude = (sign - 1) * 30 + moon["degrees"]
    assert abs((longitude - arc / 3600 + 180) % 360 - 180) * 3600 < 60


@pytest.mark.parametrize("slug,star,pada", [
    ("bandaranaike", 17, 1),  # 1899 local time differs from the publisher's +05:30.
    ("sirimavo-bandaranaike", 13, 4),
    ("m-g-ramachandran", 15, 2),
])
def test_colombo_civil_clock(slug, star, pada):
    rate_limit._hits.clear()
    row = next(r for r in CHARTS if r["source_slug"] == slug)
    result = post("birth-nakshatra/resolve", request_for(row, local=True))
    assert (result["nakshatra"]["index"], result["nakshatra"]["pada"]) == (star, pada)


@pytest.mark.parametrize("boundary", range(108))
def test_both_sides_of_every_pada(boundary):
    # One arcsecond either side, including Revati to Ashwini at zero.
    for delta in (-1, 1):
        arc = (boundary * 12000 + delta) % 1296000
        quarter = (boundary - int(delta < 0)) % 108
        star, pada, _ = adapter.drik.nakshatra_pada(arc / 3600)
        assert (star, pada) == (quarter // 4 + 1, quarter % 4 + 1)
