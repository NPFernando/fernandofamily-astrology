# Sri Lankan palm-leaf horoscopes

## Additional date-only comparisons

The [1962 manuscript](https://eap.bl.uk/archive-file/EAP1260-17-1) and [1982 manuscript](https://eap.bl.uk/archive-file/EAP1260-24-1) have catalogue dates but no reliably transcribed birth time here. We inspected the opening scans. No match is claimed. At UTC+05:30 on 16 January 1962, Krittika becomes Rohini at the first whole minutes 11:18 (Lahiri), 08:38 (Raman) and 11:07 (Krishnamurti). On 2 September 1982, Dhanishta becomes Shatabhisha at 22:13, 19:27 and 22:02 respectively. Run `python scripts/archive_dates.py` from apps/api for the geocentric Swiss Ephemeris Moshier calculation. These are comparisons of zero points, not changes to the live engine.

The [Sri Lanka National Virtual Union Catalogue](https://unioncatalogue.dlp.gov.lk/Record/nlib.207210) records a Sinhala Panchanga Grahasphuta Litha for 2018. A catalogue entry does not provide the daily numerical tables. For Tamil Vakya and Thirukanitha practice see the references below. We have no verified edition for either birth, so the application keeps the historical uncertainty explicit.

## Reading conventions

In the optional interpretation guide the 108 equal quarters run through 12 Navamsa signs nine times, beginning at Aries. See [Brihat Parashara Hora Sastra, divisions of signs](https://storage.yandexcloud.net/j108/library/hr6fkynz/Maharishi_Parashara_-_Brihat_Parasara_Hora_Sastra_%28Vol._1%29.pdf#page=71). The guide uses whole-sign houses. Sign dignity is a limited traditional classification for the seven visible planets. Nodes receive no dignity rating. Symbolic themes are editorial summaries, not empirical predictions.

## Original four sources

Four Tamil manuscripts in the [British Library Endangered Archives Programme](https://eap.bl.uk/project/EAP1260). Canvas numbers count images starting at one. These are provisional readings of handwritten sources. The catalogue and original are distinct evidence. No names or images are reproduced.

The API uses Asia/Colombo on the date in question. Coordinates below are regional proxies for comparison. Collection location alone cannot establish birthplace. For charts with no reliably read time we sampled each hour and 23:59:59 local time. Samples cannot establish a birth Nakshatra.

## Timed comparisons

- [EAP1260/72/6](https://eap.bl.uk/archive-file/EAP1260-72-6), canvases 9, 15 and 16. 6 November 2001 at 08:41, around Ambilanthurai (7.58, 81.75). The [chart](https://images.eap.bl.uk/EAP1260/EAP1260_72_6/16.jp2/full/1200,/0/default.jpg) and text indicate திருவாதிரை (Ardra) and மிதுனம் (Gemini), both reproduced. The engine gives Pada 4, which we could not confirm independently. The rising sign appears to be தனு (Sagittarius). The engine gives Scorpio at the historical UTC+06:00 offset. Moving the instant 30 minutes later to simulate UTC+05:30 still gives Scorpio. The cause remains open.
- [EAP1260/52/1](https://eap.bl.uk/archive-file/EAP1260-52-1), 21 September 1975, catalogue time 15:00 (7.7, 81.7). On [canvas 1](https://images.eap.bl.uk/EAP1260/EAP1260_52_1/1.jp2/full/1200,/0/default.jpg) the damaged grid's right column appears consistent with Saturn in Cancer, Venus in Leo and Sun and Mercury in Virgo, reading the fixed South Indian signs from the second row down. The engine gives these placements. Abbreviations are uncertain. Pisces Moon and Uttara Bhadrapada are engine outputs only.

## Date-only checks

- [EAP1260/16/1](https://searcharchives.bl.uk/catalog/040-004396346), 29 January 1952 (7.7, 81.7). The catalogue gives Avittam (Dhanishta). The samples give Shatabhisha then Purva Bhadrapada, both in Aquarius. This conflicts with the catalogue. We could not verify the time or resolve the discrepancy from the original.
- [EAP1260/5/7](https://eap.bl.uk/archive-file/EAP1260-5-7), 27 March 1927 on canvas 1 (9.77, 80.02). We used the written date despite conflicting catalogue dating. Samples give Sagittarius throughout, moving from Purva Ashadha to Uttara Ashadha. No independent star identification.

These cases are separate from the 100 published digital charts. Run `pytest tests/test_sri_lankan_manuscripts.py` from apps/api to check the transcribed fields and reproduce the engine observations offline.

## Clock and ayanamsa sensitivity

Sri Lankan Tamil practitioners use [Vakya and Thirukanitha almanacs](https://www.sundaytimes.lk/220410/plus/time-is-the-essence-of-new-year-479227.html). Neither source identifies a specific edition or table we can reproduce. A Vakya reconstruction would require the underlying traditional rules and epochs. Changing the sidereal zero point in [Swiss Ephemeris](https://www.astro.com/swisseph-download/doc/swisseph.pdf) alone cannot reproduce that system. Even the Suryasiddhanta row uses modern planetary positions.

The [Asia/Colombo history](https://github.com/eggert/tz/blob/main/asia) gives UTC+05:30 in 1952 and UTC+06:00 in November 2001. It also documents continued use of UTC+05:30 in some areas after 1996. The chart maker's clock is unknown. As a third hypothesis we interpreted 08:41 as local mean solar time at 81.75° east (4 minutes per degree, UTC+05:27). These are separate interpretations of the same wall reading. Applying longitude correction again to the civil instant would count it twice.

Run `python scripts/manuscript_sensitivity.py` from apps/api. Each pair below is the 2001 ascendant and Moon in sidereal degrees. The last column gives the first whole local minute past Dhanishta on **28 January 1952**. Boundary times use one-minute resolution and the regional coordinates above.

| Ayanamsa | +06:00 | +05:30 | Mean solar | Dhanishta exit |
|---|---|---|---|---|
| Lahiri | 231.571 / 79.040 | 238.438 / 79.323 | 239.124 / 79.352 | 18:02 |
| Krishnamurti | 231.668 / 79.137 | 238.534 / 79.420 | 239.221 / 79.448 | 17:52 |
| Raman | 233.017 / 80.486 | 239.884 / 80.769 | 240.570 / 80.798 | 15:42 |
| True Citra | 231.592 / 79.061 | 238.459 / 79.344 | 239.145 / 79.373 | 18:01 |
| Fagan/Bradley | 230.688 / 78.157 | 237.554 / 78.440 | 238.241 / 78.468 | 19:27 |
| Suryasiddhanta | 234.533 / 82.002 | 241.400 / 82.285 | 242.086 / 82.314 | 13:16 |

Sagittarius begins at 240° and Ardra ends at 80°. None of these 18 pairs satisfies both. For example Suryasiddhanta at +05:30 gives Sagittarius but moves the Moon into Punarvasu. With Lahiri the first matching civil minute is 09:18 (03:18 UTC), equivalent to 08:48 on a +05:30 clock. This tests sensitivity only. There is no evidence to revise the recorded 08:41.

All 8,640 minute samples on 29 January lie beyond the 306°40′ end of Dhanishta. Even the latest tested exit precedes midnight by over four hours. A sunrise-based day beginning on the 29th would start later still. A previous-evening date merits checking against the original, but substituting it would be speculative. Both discrepancies remain unresolved.
