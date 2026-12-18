# Sri Lankan palm-leaf horoscopes

Four Tamil manuscripts in the [British Library Endangered Archives Programme](https://eap.bl.uk/project/EAP1260). Canvas numbers count images starting at one. These are provisional readings of handwritten sources. The catalogue and original are distinct evidence. No names or images are reproduced.

The API uses Asia/Colombo on the date in question. Coordinates below are regional proxies for comparison. Collection location alone cannot establish birthplace. For charts with no reliably read time we sampled each hour and 23:59:59 local time. Samples cannot establish a birth Nakshatra.

## Timed comparisons

- [EAP1260/72/6](https://eap.bl.uk/archive-file/EAP1260-72-6), canvases 9, 15 and 16. 6 November 2001 at 08:41, around Ambilanthurai (7.58, 81.75). The [chart](https://images.eap.bl.uk/EAP1260/EAP1260_72_6/16.jp2/full/1200,/0/default.jpg) and text indicate திருவாதிரை (Ardra) and மிதுனம் (Gemini), both reproduced. The engine gives Pada 4, which we could not confirm independently. The rising sign appears to be தனு (Sagittarius). The engine gives Scorpio at the historical UTC+06:00 offset. Moving the instant 30 minutes later to simulate UTC+05:30 still gives Scorpio. The cause remains open.
- [EAP1260/52/1](https://eap.bl.uk/archive-file/EAP1260-52-1), 21 September 1975, catalogue time 15:00 (7.7, 81.7). On [canvas 1](https://images.eap.bl.uk/EAP1260/EAP1260_52_1/1.jp2/full/1200,/0/default.jpg) the damaged grid's right column appears consistent with Saturn in Cancer, Venus in Leo and Sun and Mercury in Virgo, reading the fixed South Indian signs from the second row down. The engine gives these placements. Abbreviations are uncertain. Pisces Moon and Uttara Bhadrapada are engine outputs only.

## Date-only checks

- [EAP1260/16/1](https://searcharchives.bl.uk/catalog/040-004396346), 29 January 1952 (7.7, 81.7). The catalogue gives Avittam (Dhanishta). The samples give Shatabhisha then Purva Bhadrapada, both in Aquarius. This conflicts with the catalogue. We could not verify the time or resolve the discrepancy from the original.
- [EAP1260/5/7](https://eap.bl.uk/archive-file/EAP1260-5-7), 27 March 1927 on canvas 1 (9.77, 80.02). We used the written date despite conflicting catalogue dating. Samples give Sagittarius throughout, moving from Purva Ashadha to Uttara Ashadha. No independent star identification.

These cases are separate from the 100 published digital charts. Run `pytest tests/test_sri_lankan_manuscripts.py` from apps/api to check the transcribed fields and reproduce the engine observations offline.
