"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/lib/locale-context";
import { nakshatraName, translateEnum } from "@/lib/i18n";
import {
  birthCalculationError, fetchBirthChart, type BirthChart, type BirthChartRequest, type Sensitivity,
} from "@/lib/api-client";

const kinds = ["lagna", "nakshatra", "pada"] as const;
const button = "rounded-lg border border-current/25 px-3 py-2 text-sm font-semibold disabled:opacity-40";

// Historical offsets can include seconds, which Date.parse does not accept.
function epoch(at: string) {
  const zone = at.slice(19);
  const [hours, minutes, seconds = 0] = zone.slice(1).split(":").map(Number);
  const offset = zone === "Z" ? 0 : (zone.startsWith("-") ? -1 : 1) * (hours * 3600 + minutes * 60 + seconds);
  return Date.parse(at.slice(0, 19) + "Z") - offset * 1000;
}

function localTime(ms: number, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
    minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZoneName: "longOffset",
  }).format(ms).replace("GMT", "UTC");
}

function changeTime(at: string) {
  return at.slice(0, 19).replace("T", " ") + " UTC" + at.slice(19).replace("Z", "+00:00");
}

function angle(value: number) {
  return value.toFixed(3) + "°";
}

function Comparison({ charts }: { charts: [BirthChart, BirthChart] }) {
  const { dict, locale } = useLocale();
  const c = dict.birthTimeline;
  const sign = (key: string) => translateEnum(dict, "rashis", key);
  const rows: { title: string; cells: string[]; degrees?: string[] }[] = [];
  const add = (title: string, cell: (chart: BirthChart) => string, degree?: (chart: BirthChart) => number) => {
    rows.push({ title, cells: charts.map(cell), degrees: degree && charts.map((chart) => angle(degree(chart))) });
  };
  const quarter = (chart: BirthChart) => {
    const moon = chart.placements.find((p) => p.key === "moon")!;
    return Math.floor(((moon.rashi_index - 1) * 30 + moon.degrees) * 108 / 360);
  };
  add(dict.sensitivity.lagna, (chart) => sign(chart.ascendant_rashi_key), (chart) => chart.ascendant_degrees);
  add(dict.sensitivity.nakshatra, (chart) => nakshatraName(Math.floor(quarter(chart) / 4) + 1, locale));
  add(dict.sensitivity.pada, (chart) => String(quarter(chart) % 4 + 1));
  for (const { key } of charts[0].placements) {
    const planet = (chart: BirthChart) => chart.placements.find((p) => p.key === key)!;
    add(translateEnum(dict, "horaPlanets", key), (chart) => {
      const p = planet(chart);
      const house = (p.rashi_index - chart.ascendant_rashi_index + 12) % 12 + 1;
      return `${sign(p.rashi_key)} · ${c.house} ${house}`;
    }, (chart) => planet(chart).degrees);
  }
  return (
    <>
      <p className="my-2 text-sm print:text-xs">{rows.some((r) => r.cells[0] !== r.cells[1]) ? c.changes : c.same}</p>
      <table className="w-full table-fixed text-left text-xs sm:text-sm print:text-xs [overflow-wrap:anywhere]">
        <caption className="sr-only">{c.heading}</caption>
        <thead><tr className="border-b border-current/25">
          <th className="w-1/4 py-2" scope="col">{c.position}</th>
          {[c.base, c.selected].map((name) => <th key={name} scope="col" className="p-1">{name}</th>)}
        </tr></thead>
        <tbody>{rows.map(({title, cells, degrees}) => (
          <tr key={title} className={cells[0] !== cells[1] ? "bg-accent/15 font-semibold print:bg-gray-200" : "border-b border-current/10"}>
            <th scope="row" className="py-2 pr-1 print:py-1">{title}</th>
            {cells.map((value, i) => <td key={i} className="p-1">
              {value}{degrees && <span className="block text-xs font-normal tabular-nums print:inline"> {degrees[i]}</span>}
            </td>)}
          </tr>
        ))}</tbody>
      </table>
    </>
  );
}

type Props = { request: BirthChartRequest; result: Sensitivity; minutes: number };

export function BirthTimeline({ request, result, minutes }: Props) {
  const { dict, locale } = useLocale();
  const c = dict.birthTimeline;
  const s = dict.sensitivity;
  const anchor = epoch(result.nakshatra.starts_at) + result.nakshatra.seconds_since * 1000;
  const events = kinds.flatMap((kind) => {
    const row = result[kind];
    if (!row) return [];
    return [-row.seconds_since, row.seconds_until].map((seconds) => ({
      kind, seconds, minute: seconds <= 0 ? Math.ceil(seconds / 60) - 1 : Math.ceil(seconds / 60),
    }));
  }).filter((e) => Math.abs(e.minute) <= minutes).sort((a, b) => a.seconds - b.seconds);
  const nearest = [...events].sort((a,b) => Math.abs(a.seconds) - Math.abs(b.seconds))[0];
  const [shift, setShift] = useState(nearest?.minute ?? minutes);
  const [charts, setCharts] = useState<[BirthChart, BirthChart] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const target = anchor + shift * 60000;
  const signed = (n: number) => (n > 0 ? "+" : "") + n + " " + s.minutes;
  const stamp = (ms: number) => localTime(ms, request.iana_tz);
  function select(n: number) {
    if (n === shift || loading) return;
    setShift(n);
    setCharts(null);
    setError("");
  }
  async function compare() {
    setLoading(true);
    setError("");
    try {
      // UTC preserves the correct occurrence in repeated local hours.
      const iso = new Date(target).toISOString();
      setCharts(await Promise.all([fetchBirthChart(request), fetchBirthChart({
        ...request, birth_date: iso.slice(0, 10), birth_time: iso.slice(11, 19), iana_tz: "UTC",
      })]));
    } catch (err) {
      setError(birthCalculationError(err, dict.ui));
    } finally {
      setLoading(false);
    }
  }

  const times = (
    <div className="grid gap-2 text-sm tabular-nums sm:grid-cols-2 print:grid-cols-2 print:text-xs">
      <p><strong className="block">{c.base}</strong>{stamp(anchor)}</p>
      <p><strong className="block">{c.selected} ({signed(shift)})</strong>{stamp(target)}</p>
    </div>
  );
  const report = (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">{c.report}</h2>
      <p className="break-words">{request.location_name} · {request.latitude}, {request.longitude} · {request.iana_tz}</p>
      {times}
      <h3 className="font-bold">{c.transitions} · ±{minutes} {s.minutes}</h3>
      {kinds.map((kind) => {
        const row = result[kind];
        if (!row) return <p key={kind}>{s.polar}</p>;
        const label = (value: string) => kind === "lagna" ? translateEnum(dict, "rashis", value)
          : kind === "nakshatra" ? nakshatraName(Number(value), locale) : value;
        return <div key={kind} className="break-inside-avoid border-t border-current/20 pt-1">
          <strong>{s[kind]} · {label(row.current)} · {events.some(e => e.kind === kind) ? s.changes : s.stable} ±{minutes} {s.minutes}</strong>
          <p>{changeTime(row.starts_at)} · {label(row.previous)} → {label(row.current)}</p>
          <p>{changeTime(row.ends_at)} · {label(row.current)} → {label(row.following)}</p>
        </div>;
      })}
      {charts && <Comparison charts={charts} />}
      <p className="text-xs">{c.note}</p>
    </div>
  );
  return (
    <div className="mt-5 rounded-xl border border-current/15 bg-white/60 p-3 sm:p-5 dark:bg-black/20" data-testid="birth-timeline">
      <h3 className="text-lg font-bold">{c.title}</h3>
      <p className="mb-4 mt-1 text-sm">{c.hint}</p>
      {times}
      <div className="relative mx-2 mt-4 h-4" aria-hidden="true">
        <span className="absolute left-1/2 h-4 border-l border-current" />
        {events.map((e) => <span key={e.kind + e.seconds} className="absolute top-1 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-accent"
          style={{ left: `${50 + 50 * e.seconds / (60 * minutes)}%` }} />)}
      </div>
      <input type="range" min={-minutes} max={minutes} step={1} value={shift} disabled={loading}
        aria-label={c.title} aria-valuetext={signed(shift) + " · " + stamp(target)}
        className="block h-7 w-full cursor-pointer accent-accent"
        onChange={(e) => select(Number(e.target.value))} />
      <div className="flex justify-between text-xs tabular-nums">
        <span>{signed(-minutes)}</span><span>0</span><span>{signed(minutes)}</span>
      </div>
      <div className="my-3 flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={button} disabled={loading || shift <= -minutes} onClick={() => select(shift - 1)} aria-label={c.minus}>−1</button>
        <button type="button" className={button} disabled={loading || shift === 0} onClick={() => select(0)}>{c.reset}</button>
        <button type="button" className={button} disabled={loading || shift >= minutes} onClick={() => select(shift + 1)} aria-label={c.plus}>+1</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {!events.length && <p className="text-sm">{c.none}</p>}
        {events.map((e) => (
          <button key={e.kind + e.seconds} type="button" className={button + " aria-pressed:bg-accent/15"}
            disabled={loading} aria-pressed={shift === e.minute} onClick={() => select(e.minute)}>
            {s[e.kind]} · {stamp(anchor + e.seconds * 1000).slice(11, 19)} → {signed(e.minute)}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={loading || !shift || !!charts} onClick={compare}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {loading ? dict.ui.loading : c.compare}
        </button>
        <button type="button" className={button} disabled={loading} onClick={() => window.print()}>{c.print}</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {charts && <section data-testid="chart-comparison" className="mt-4">
        <h3 className="font-bold">{c.heading}</h3>
        {times}
        <Comparison charts={charts} />
      </section>}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold">{c.preview}</summary>
        <div className="mt-3">{report}</div>
      </details>
      {createPortal(<div className="birth-print hidden">{report}</div>, document.body)}
    </div>
  );
}
