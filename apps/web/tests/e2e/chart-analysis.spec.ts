import { expect, test } from "@playwright/test";
import {
  changesWithin,
  civilDate,
  currentPeriod,
  upcoming,
  crossCheck,
  type ReportResult,
  type Extra,
} from "../../lib/horoscope/analysis";
import { epoch } from "../../lib/horoscope/clock";

test("time zones, local midnight and end-exclusive boundaries", () => {
  const now = epoch("2001-11-06T00:05:00+06:00");
  expect(civilDate(now, "Asia/Colombo")).toBe("2001-11-06");
  expect(civilDate(now, "UTC")).toBe("2001-11-05");
  expect(epoch("1899-01-01T05:19:32+05:19:32")).toBe(Date.UTC(1899, 0, 1));
  const row = {
    seconds_since: 900,
    seconds_until: 901,
    previous: "1",
    current: "2",
    following: "3",
    starts_at: "",
    ends_at: "",
  };
  expect(changesWithin(row, 15)).toBe(false);
  expect(changesWithin({ ...row, seconds_until: 900 }, 15)).toBe(true);
  const windows = [
    [-10, 0],
    [12, 40],
    [-3, 1],
    [1440, 1490],
  ].map(([start, end]) => ({
    starts_at: new Date(now + 60000 * start).toISOString(),
    ends_at: new Date(now + 60000 * end).toISOString(),
  })) as NonNullable<Extra["today"]>["windows"];
  expect(upcoming(windows, now)).toEqual([windows[2], windows[1]]);
  const periods = ["2020", "2021"].map((year) => ({
    key: year,
    start_date: year + "-01-01",
    end_date: Number(year) + 1 + "-01-01",
    duration_years: 1,
    antardashas: [],
  }));
  expect(currentPeriod(periods, "2021-01-01")?.mahadasha.key).toBe("2021");
});

test("cross-checks distinguish method disagreement from engine provenance", () => {
  const engine = { commit: "one", ephemeris_manifest_checksum: "a" };
  const data = {
    identity: {
      engine,
      nakshatra: { index: 1, pada: 2 },
      moon_rashi: { index: 1 },
    },
    chart: {
      engine,
      ascendant_rashi_index: 1,
      ascendant_degrees: 0,
      ascendant_rashi_key: "mesha",
      placements: [{ key: "moon", rashi_index: 1, degrees: 4 }],
    },
    dasha: { engine },
  } as unknown as ReportResult;
  const extra = {
    d9: {
      engine,
      ascendant_rashi_index: 1,
      placements: [{ key: "moon", rashi_index: 2 }],
    },
    sensitivity: {
      nakshatra: { current: "1" },
      pada: { current: "2" },
      lagna: { current: "mesha" },
    },
  } as Extra;
  expect(crossCheck(data, extra)).toEqual([]);
  extra.d9!.placements[0].rashi_index = 3;
  expect(crossCheck(data, extra)).toEqual(["D9"]);
  extra.d9!.engine = { ...extra.d9!.engine, commit: "two" };
  expect(crossCheck(data, extra)).toEqual(["D9", "Engine"]);
});
