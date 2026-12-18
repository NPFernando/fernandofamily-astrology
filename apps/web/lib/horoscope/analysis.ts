import type {
  BirthChart,
  BirthChartRequest,
  BirthNakshatraResponse,
  DashaTimeline,
  NavamsaChart,
  Sensitivity,
  WindowsResponse,
} from "@/lib/api-client";

export type ReportResult = {
  request: BirthChartRequest;
  identity: BirthNakshatraResponse;
  chart: BirthChart;
  dasha: DashaTimeline;
};
export type Extra = {
  d9?: NavamsaChart;
  sensitivity?: Sensitivity;
  today?: WindowsResponse;
};

export const kinds = ["lagna", "nakshatra", "pada"] as const;

export function civilDate(instant: number, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

export function currentPeriod(periods: DashaTimeline["periods"], day: string) {
  const mahadasha = periods.find(
    (p) => p.start_date <= day && day < p.end_date,
  );
  if (!mahadasha) return null;
  const antardasha =
    mahadasha.antardashas.find(
      (p) => p.start_date <= day && day < p.end_date,
    ) ?? null;
  return { mahadasha, antardasha };
}

export function upcoming(windows: WindowsResponse["windows"], now: number) {
  return windows
    .filter(
      (w) =>
        Date.parse(w.ends_at) > now && Date.parse(w.starts_at) < now + 86400000,
    )
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}

export function quarter(chart: BirthChart) {
  const moon = chart.placements.find((p) => p.key === "moon");
  if (
    !moon ||
    !Number.isFinite(moon.degrees) ||
    moon.degrees < 0 ||
    moon.degrees >= 30
  )
    throw new Error("Invalid D1 Moon position");
  return Math.floor((((moon.rashi_index - 1) * 30 + moon.degrees) * 108) / 360);
}

export function crossCheck(
  { chart, identity, dasha }: ReportResult,
  { d9, sensitivity }: Extra,
) {
  const q = quarter(chart);
  const issues: string[] = [];
  const { index, pada } = identity.nakshatra;
  if (
    q !== (index - 1) * 4 + pada - 1 ||
    chart.placements.find((p) => p.key === "moon")?.rashi_index !==
      identity.moon_rashi.index
  )
    issues.push("D1");
  if (
    d9 &&
    (d9.placements.find((p) => p.key === "moon")?.rashi_index !==
      (q % 12) + 1 ||
      d9.ascendant_rashi_index !==
        1 +
          (Math.floor(
            (((chart.ascendant_rashi_index - 1) * 30 +
              chart.ascendant_degrees) *
              108) /
              360,
          ) %
            12))
  )
    issues.push("D9");
  if (
    sensitivity &&
    (Number(sensitivity.nakshatra.current) !== index ||
      Number(sensitivity.pada.current) !== pada ||
      (sensitivity.lagna &&
        sensitivity.lagna.current !== chart.ascendant_rashi_key))
  )
    issues.push("±");
  if (
    [identity.engine, dasha.engine, d9?.engine].some(
      (engine) =>
        engine &&
        (engine.commit !== chart.engine.commit ||
          engine.ephemeris_manifest_checksum !==
            chart.engine.ephemeris_manifest_checksum),
    )
  )
    issues.push("Engine");
  return issues;
}

export function changesWithin(row: Sensitivity["lagna"], minutes: number) {
  return (
    !!row &&
    (row.seconds_since < minutes * 60 || row.seconds_until <= minutes * 60)
  );
}

export function changedSigns(chart: BirthChart, charts: BirthChart[]) {
  const changed = chart.placements
    .filter((p) =>
      charts.some(
        (other) =>
          other.ascendant_rashi_key !== chart.ascendant_rashi_key ||
          other.placements.find((g) => g.key === p.key)?.rashi_key !==
            p.rashi_key,
      ),
    )
    .map((p) => p.rashi_key);
  if (
    charts.some(
      (other) => other.ascendant_rashi_key !== chart.ascendant_rashi_key,
    )
  )
    changed.push(chart.ascendant_rashi_key);
  return changed;
}
