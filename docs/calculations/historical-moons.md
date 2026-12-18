# Historical birth Moon checks

[100 source rows](../../apps/api/tests/fixtures/historical_moons.csv) · [Regression tests](../../apps/api/tests/test_historical_moons.py)

Each row reproduces a public AstroSage chart using its stated coordinates, local date, time and numeric UTC offset. Append the source slug and `-birth-chart.asp` to `https://www.astrosage.com/celebrity-horoscope/`. For example, see [Sirimavo Bandaranaike](https://www.astrosage.com/celebrity-horoscope/sirimavo-bandaranaike-birth-chart.asp), [M. G. Ramachandran](https://www.astrosage.com/celebrity-horoscope/m-g-ramachandran-birth-chart.asp) and [Bandaranaike](https://www.astrosage.com/celebrity-horoscope/bandaranaike-birth-chart.asp).

The sample spans 1802–1967. We selected distinct historical figures, prioritized Sri Lankan locations, and balanced the sample across the 27 stars before comparing engine outputs. We excluded noon defaults and entries marked Dirty Data. AstroSage labels 29 entries Accurate and 71 Reference. Those labels belong to the publisher. No independent verification of civil records, geographic coordinates or actual birth times is implied. In particular, the [Lincoln entry](https://www.astrosage.com/celebrity-horoscope/abraham-lincoln-birth-chart.asp) illustrates why chart coordinates should not be reused as biographical evidence. The check concerns the geocentric Moon and does not establish ascendant accuracy. No handwritten manuscripts are counted.

## Calculation

Subtract the stated offset to obtain UTC. Using the published Moon longitude within its sign, add 30 degrees per preceding sign and convert to integer arcseconds. Each Nakshatra spans 48,000 arcseconds, each Pada spans 12,000 and each sign spans 108,000. Count from zero, then add one to each display index. The test checks the published star name and Pada as well as the independently derived indices. It compares both the birth identity and D1 endpoints. D1 Moon error must remain below one arcminute, using circular distance. Exact classifications must agree even near a boundary.

All 100 reference instants matched for star, Pada and Moon sign. The largest observed absolute difference was 49.98 arcseconds. The 100 examples cover 67 distinct star and quarter combinations. Separate synthetic tests check one arcsecond before and after each of the 108 quarter boundaries, including the zodiac wrap. They are not historical births.

## Clock conventions

For 8 January 1899 at 10:00, the published +05:30 offset gives 04:30 UTC and Vishakha 4. The [IANA Asia/Colombo record](https://github.com/eggert/tz/blob/main/asia) gives +05:19:32 for this date. The resulting 04:40:28 UTC instant gives Anuradha 1. The other two Sri Lankan examples agree under both conventions. Keep source-offset reproduction separate from local civil-time interpretation.

The [public Sinhala palm-leaf image](https://commons.wikimedia.org/wiki/File:Horoscope_20th.jpg) does not provide a sufficiently legible, complete birth record for this comparison. Additional evidence would need an identifiable date, time convention, place, and legible recorded result.

Run `python -m pytest tests/test_historical_moons.py -q` from `apps/api` with the development requirements installed. The tests use no external network services.
