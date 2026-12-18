from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from app.core import rate_limit
from app.main import app

client = TestClient(app)
PATH = "/api/v1/birth-chart/sensitivity"
BASE = {
    "location_name": "Reference", "latitude": 7.58, "longitude": 81.75,
    "iana_tz": "Asia/Colombo", "birth_date": "2001-11-06", "birth_time": "08:41",
}


@pytest.fixture(autouse=True)
def isolate_limits(monkeypatch):
    monkeypatch.setattr(rate_limit, "_hits", {})


def calculate(**kwargs):
    response = client.post(PATH, json=BASE | kwargs)
    assert response.status_code == 200, response.text
    return response.json()


def test_lagna_and_shared_star_pada_boundary():
    data = calculate()
    lagna = data["lagna"]
    assert (lagna["current"], lagna["following"]) == ("vrischika", "dhanu")
    assert lagna["ends_at"].startswith("2001-11-06T09:17:")
    assert lagna["ends_at"].endswith("+06:00")
    assert calculate(birth_time="09:18")["lagna"]["current"] == "dhanu"
    assert data["nakshatra"]["current"] == "6"
    assert data["nakshatra"]["ends_at"] == data["pada"]["ends_at"]
    assert data["pada"]["following"] == "1"


def test_midnight_and_previous_day():
    star = calculate(birth_date="1952-01-29", birth_time="00:00")["nakshatra"]
    assert (star["previous"], star["current"]) == ("23", "24")
    assert star["starts_at"].startswith("1952-01-28T18:01:")
    assert star["starts_at"].endswith("+05:30")


def test_dst_elapsed_time():
    birth = "2024-03-10T01:59:00-05:00"
    row = calculate(iana_tz="America/New_York", latitude=40.7, longitude=-74,
                    birth_date=birth[:10], birth_time="01:59")["nakshatra"]
    assert row["ends_at"].endswith("-04:00")
    delta = datetime.fromisoformat(row["ends_at"]) - datetime.fromisoformat(birth)
    assert delta.total_seconds() == row["seconds_until"]


@pytest.mark.parametrize("day,clock", [("2024-03-10", "02:30"), ("2024-11-03", "01:30")])
def test_invalid_wall_time(day, clock):
    body = BASE | {"iana_tz": "America/New_York", "birth_date": day, "birth_time": clock}
    assert client.post(PATH, json=body).status_code == 422


def test_polar_lunar_only():
    data = calculate(latitude=70)
    assert data["lagna"] is None
    assert data["pada"]["current"] == "4"
