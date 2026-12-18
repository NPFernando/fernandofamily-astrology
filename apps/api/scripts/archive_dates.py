"""One-minute catalogue sensitivity checks. Run out of process."""
import swisseph as swe


def transition(year, month, day, mode):
    swe.set_sid_mode(mode)
    last = None
    for minute in range(1440):
        jd = swe.julday(year, month, day, minute / 60 - 5.5)
        moon = swe.calc_ut(jd, swe.MOON, swe.FLG_SIDEREAL | swe.FLG_MOSEPH)[0][0]
        star = int(moon * 27 / 360) + 1
        if last is not None and last != star:
            return last, star, f"{minute // 60:02}:{minute % 60:02}"
        last = star
    raise ValueError("No transition")


if __name__ == "__main__":
    for date, star, times in [
        ((1962, 1, 16), 3, ["11:18", "08:38", "11:07"]),
        ((1982, 9, 2), 23, ["22:13", "19:27", "22:02"]),
    ]:
        for mode, expected in zip(
            [swe.SIDM_LAHIRI, swe.SIDM_RAMAN, swe.SIDM_KRISHNAMURTI], times, strict=True
        ):
            actual = transition(*date, mode)
            assert actual == (star, star + 1, expected)
            print(date, swe.get_ayanamsa_name(mode), actual)
