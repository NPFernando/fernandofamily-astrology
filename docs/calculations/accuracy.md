# Calculation reference checks

Run `python -m pytest -q` from apps/api with requirements-dev.txt installed.
The tests require no third-party network calls or real birth records.

## Planetary positions

The frozen positions in test_phase3_accuracy.py were generated separately
with [Astronomy Engine 2.1.19](https://pypi.org/project/astronomy-engine/2.1.19/).
For each UTC instant use Time.Parse, then Ecliptic(GeoVector(body, time, True)).elon
for Sun, Moon, Mars, Mercury, Jupiter, Venus and Saturn, in that order.
The instants are 2000-01-01 00:00 UTC, 1990-01-14 21:30 UTC and
2026-12-18 00:00 UTC. Use the approximate Lahiri offsets in the test.
The 0.04 degree comparison bound allows for different ephemerides and
the rounded offset. It is a regression tolerance, not a precision guarantee.

The independent tropical ascendant uses local sidereal angle h from
15 times SiderealTime plus east longitude, latitude f and obliquity e
of 23.44 degrees. Evaluate atan2(-cos h, sin h cos e + tan f sin e)
plus 180 degrees, normalized to a circle. D9 divides each sign into nine
equal parts. Dasha tests check the lunar starting lord, 120-year cycle
and 81 contiguous subperiods alongside the existing textbook case.

## Calendars and traditional rules

- [IANA Asia transitions](https://github.com/eggert/tz/blob/main/asia) underpin
  the exact birth offsets and the skipped and repeated Colombo time tests.
- For Sri Lanka the existing 2021–26 fixture and the [Central Bank 2027 calendar](https://www.cbsl.gov.lk/en/about/about-the-bank/bank-holidays-2027)
  supply 85 holiday dates. Check the raw lunar calculation separately.
  Calendar labels follow published observances even when lunar months differ.
- Sunrise determines the first daily star, pada, tithi and yoga. Each following
  star begins at pada 1. The Moon crosses 27 equal sectors, including the
  360 to 0 degree transition. Weekday Rahu Kalam uses daylight eighths.
- The waxing Sunday Vulture example in [G. R. Narasimhan, page 11](https://digitalassets.flexifunnels.com/digital_assets/22673/FULLCHARTOFPANCHPAKSHIACITIVITY_WZdCUnfSQN.pdf#page=11)
  agrees on the first five activities and bird sequence. For the first
  144-minute period its proportions are 30/36/48/18/12. The pinned PyJHora
  table uses 30/30/24/24/36. Retain the pinned convention consistently.
- Porondam checks the seven implemented factors, including both parties
  across a Moon-sign boundary. Schools differ. This does not validate
  additional factors or establish predictive accuracy.
