"""Run in a dedicated process because Swiss Ephemeris sidereal mode is mutable."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import swisseph as swe

ZONE = ZoneInfo("Asia/Colombo")
BIRTH = datetime(2001, 11, 6, 8, 41, tzinfo=ZONE)
MIDNIGHT = datetime(1952, 1, 29, tzinfo=ZONE)
FLAGS = swe.FLG_MOSEPH | swe.FLG_SIDEREAL


def julian(local, minutes):
    utc = local + timedelta(minutes=minutes) - local.utcoffset()
    return swe.julday(utc.year, utc.month, utc.day, utc.hour + utc.minute / 60)


def moon(local, minutes):
    return swe.calc_ut(julian(local, minutes), swe.MOON, FLAGS)[0][0]


def asc(minutes):
    return swe.houses_ex(julian(BIRTH, minutes), 7.58, 81.75, flags=swe.FLG_SIDEREAL)[1][0]


def first_minute(start, end, predicate):
    assert not predicate(start) and predicate(end)
    while end - start > 1:
        middle = (start + end) // 2
        if predicate(middle):
            end = middle
        else:
            start = middle
    return end


def compare():
    assert BIRTH.utcoffset() == timedelta(hours=6)
    assert MIDNIGHT.utcoffset() == timedelta(minutes=330)
    for mode in (swe.SIDM_LAHIRI, swe.SIDM_KRISHNAMURTI, swe.SIDM_RAMAN,
                 swe.SIDM_TRUE_CITRA, swe.SIDM_FAGAN_BRADLEY, swe.SIDM_SURYASIDDHANTA):
        swe.set_sid_mode(mode)
        cases = [(asc(m), moon(BIRTH, m)) for m in (0, 30, 33)]
        rising = first_minute(0, 60, lambda m: asc(m) >= 240)
        exit_min = first_minute(-720, 0, lambda m: moon(MIDNIGHT, m) >= 920 / 3)
        samples = [moon(MIDNIGHT, m) for m in range(1440)]
        assert all(920 / 3 <= angle < 330 for angle in samples)
        assert all(not (240 <= a < 270 and 200 / 3 <= b < 80) for a, b in cases)
        if mode == swe.SIDM_LAHIRI:
            assert (rising, exit_min) == (37, -358)
            assert 240 <= asc(37) < 270 and 200 / 3 <= moon(BIRTH, 37) < 80
        print(swe.get_ayanamsa_name(mode), [(round(a, 3), round(b, 3)) for a, b in cases],
              rising, round(samples[0], 3), exit_min)


if __name__ == "__main__":
    compare()
