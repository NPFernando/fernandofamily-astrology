"""Bracket the current Lahiri intervals on a continuous UTC axis."""
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel

from app.modules.birth_chart import adapter
from app.modules.birth_chart.requests import BirthChartRequest
from app.modules.pancha_pakshi import adapter as pp
from app.modules.pancha_pakshi.calculator import birth_offset_hours
from app.modules.pancha_pakshi.errors import InvalidInputError
from app.modules.pancha_pakshi.validation import (
    validate_location,
    validate_supported_date,
)
from app.modules.panchanga.repository import RASHI_KEYS


class Interval(BaseModel):
    previous: str
    current: str
    following: str
    starts_at: datetime
    ends_at: datetime
    seconds_since: int
    seconds_until: int


class Sensitivity(BaseModel):
    lagna: Interval | None
    nakshatra: Interval
    pada: Interval


def boundaries(sample, step, instant, tz):
    current = sample(0)

    def find(direction):
        # Keep the inner sample inside the current interval. Search no
        # further than 36 hours, even if the ephemeris stops advancing.
        inside = 0
        for distance in range(step, 36 * 3600 + 1, step):
            outside = direction * distance
            if sample(outside) != current:
                break
            inside = outside
        else:
            raise InvalidInputError("transition_out_of_range")
        while abs(outside - inside) > 1:
            mid = (outside + inside) // 2
            if sample(mid) == current:
                inside = mid
            else:
                outside = mid
        return max(inside, outside), sample(outside)

    start, previous = find(-1)
    end, following = find(1)
    return Interval(
        previous=previous, current=current, following=following,
        starts_at=(instant + timedelta(seconds=start)).astimezone(tz),
        ends_at=(instant + timedelta(seconds=end)).astimezone(tz),
        seconds_since=-start, seconds_until=end,
    )


def sensitivity(body: BirthChartRequest) -> Sensitivity:
    tz = validate_location(body.latitude, body.longitude, body.iana_tz)
    validate_supported_date(body.birth_date, "birth_date")
    if not 1200 <= body.birth_date.year <= 2399:
        raise InvalidInputError("transition_out_of_range")
    birth_offset_hours(body.birth_date, body.birth_time, tz)
    instant = datetime.combine(body.birth_date, body.birth_time, tzinfo=tz).replace(
        microsecond=0
    ).astimezone(timezone.utc)
    for hours in (-36, 36):
        validate_supported_date((instant + timedelta(hours=hours)).date(), "birth_date")
    adapter.ensure_ayanamsa()
    place = pp.place(body.location_name, body.latitude, body.longitude, 0)
    jd = pp.julian_day_number(
        pp.date(instant.year, instant.month, instant.day),
        (instant.hour, instant.minute, instant.second),
    )

    def lagna(seconds):
        index, _ = adapter.ascendant_rashi(jd + seconds / 86400, place)
        return RASHI_KEYS[index]

    def lunar(seconds):
        angle = adapter.drik.lunar_longitude(jd + seconds / 86400)
        return adapter.drik.nakshatra_pada(angle)

    # Near the polar circles the ascendant can reverse or skip signs.
    return Sensitivity(
        lagna=boundaries(lagna, 120, instant, tz) if abs(body.latitude) <= 65 else None,
        nakshatra=boundaries(lambda s: str(lunar(s)[0]), 3600, instant, tz),
        pada=boundaries(lambda s: str(lunar(s)[1]), 1800, instant, tz),
    )
