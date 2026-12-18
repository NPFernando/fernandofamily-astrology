"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { RasiStyleChart } from "@/components/charts/RasiStyleChart";
import { useLocale } from "@/lib/locale-context";
import { nakshatraName, translateEnum } from "@/lib/i18n";
import {
  birthCalculationError,
  type BirthChart,
  type BirthChartRequest,
  type Sensitivity,
} from "@/lib/api-client";

import { Comparison } from "./Comparison";
import { changedSigns, kinds } from "@/lib/horoscope/analysis";
import { lahiri } from "@/lib/horoscope/engine";
import { epoch, localTime, changeTime } from "@/lib/horoscope/clock";
const button =
  "rounded-lg border border-current/25 px-3 py-2 text-sm font-semibold disabled:opacity-40";

type Props = {
  request: BirthChartRequest;
  result: Sensitivity;
  minutes: number;
};

export function BirthTimeline({ request, result, minutes }: Props) {
  const { dict, locale } = useLocale();
  const c = dict.birthTimeline;
  const s = dict.sensitivity;
  const anchor =
    epoch(result.nakshatra.starts_at) + result.nakshatra.seconds_since * 1000;
  const events = kinds
    .flatMap((kind) => {
      const row = result[kind];
      if (!row) return [];
      return [-row.seconds_since, row.seconds_until].map((seconds) => ({
        kind,
        seconds,
        minute:
          seconds <= 0 ? Math.ceil(seconds / 60) - 1 : Math.ceil(seconds / 60),
      }));
    })
    .filter((e) => Math.abs(e.minute) <= minutes)
    .sort((a, b) => a.seconds - b.seconds);
  const nearest = [...events].sort(
    (a, b) => Math.abs(a.seconds) - Math.abs(b.seconds),
  )[0];
  const [shift, setShift] = useState(nearest?.minute ?? minutes);
  const [charts, setCharts] = useState<BirthChart[] | null>(null);
  const [extra, setExtra] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [clockError, setClockError] = useState(false);
  const [range, setRange] = useState(minutes);
  const en = locale === "en";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  if (range !== minutes && !loading) {
    setRange(minutes);
    if (
      Math.abs(shift) > minutes ||
      (extra !== null && Math.abs(extra) > minutes)
    ) {
      setShift(nearest?.minute ?? minutes);
      setExtra(null);
      setCharts(null);
    }
  }
  const target = anchor + shift * 60000;
  const signed = (n: number) => (n > 0 ? "+" : "") + n + " " + s.minutes;
  const stamp = (ms: number) => localTime(ms, request.iana_tz);
  function select(n: number) {
    setClockError(false);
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
      const alternatives = extra === null ? [shift] : [shift, extra];
      setCharts(await lahiri.candidates(request, anchor, alternatives));
    } catch (err) {
      setError(birthCalculationError(err, dict.ui));
    } finally {
      setLoading(false);
    }
  }

  const times = (
    <div className="grid gap-2 text-sm tabular-nums sm:grid-cols-2 print:grid-cols-2 print:text-xs">
      <p>
        <strong className="block">{c.base}</strong>
        {stamp(anchor)}
      </p>
      <p>
        <strong className="block">
          {c.selected} ({signed(shift)})
        </strong>
        {stamp(target)}
      </p>
      {extra !== null && (
        <p>
          <strong className="block">
            {c.selected} B ({signed(extra)})
          </strong>
          {stamp(anchor + extra * 60000)}
        </p>
      )}
    </div>
  );
  const report = (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">{c.report}</h2>
      {!hidden && (
        <>
          <p className="break-words">
            {request.location_name} · {request.latitude}, {request.longitude} ·{" "}
            {request.iana_tz}
          </p>
          {times}
        </>
      )}
      <strong>
        {charts
          ? c.heading
          : en
            ? "Transitions only · no comparison included"
            : "වෙනස්කම් පමණි · සැසඳීම ඇතුළත් නැත"}
      </strong>
      <h3 className="font-bold">
        {c.transitions} · ±{minutes} {s.minutes}
      </h3>
      {kinds.map((kind) => {
        const row = result[kind];
        if (!row) return <p key={kind}>{s.polar}</p>;
        const label = (value: string) =>
          kind === "lagna"
            ? translateEnum(dict, "rashis", value)
            : kind === "nakshatra"
              ? nakshatraName(Number(value), locale)
              : value;
        return (
          <div
            key={kind}
            className="break-inside-avoid border-t border-current/20 pt-1"
          >
            <strong>
              {s[kind]} · {label(row.current)} ·{" "}
              {events.some((e) => e.kind === kind) ? s.changes : s.stable} ±
              {minutes} {s.minutes}
            </strong>
            <p>
              {hidden
                ? signed(-Math.ceil(row.seconds_since / 60))
                : changeTime(row.starts_at)}{" "}
              · {label(row.previous)} → {label(row.current)}
            </p>
            <p>
              {hidden
                ? signed(Math.ceil(row.seconds_until / 60))
                : changeTime(row.ends_at)}{" "}
              · {label(row.current)} → {label(row.following)}
            </p>
          </div>
        );
      })}
      {charts && <Comparison charts={charts} />}
      <p className="text-xs">{c.note}</p>
    </div>
  );
  return (
    <div
      className="mt-5 rounded-xl border border-current/15 bg-white/60 p-3 sm:p-5 dark:bg-black/20"
      data-testid="birth-timeline"
    >
      <h3 className="text-lg font-bold">{c.title}</h3>
      <p className="mb-4 mt-1 text-sm">{c.hint}</p>
      {times}
      <div className="relative mx-2 mt-4 h-4" aria-hidden="true">
        <span className="absolute left-1/2 h-4 border-l border-current" />
        {events.map((e) => (
          <span
            key={e.kind + e.seconds}
            className="absolute top-1 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-accent"
            style={{ left: `${50 + (50 * e.seconds) / (60 * minutes)}%` }}
          />
        ))}
      </div>
      <input
        type="range"
        min={-minutes}
        max={minutes}
        step={1}
        value={shift}
        disabled={loading}
        aria-label={c.title}
        aria-valuetext={signed(shift) + " · " + stamp(target)}
        className="block h-7 w-full cursor-pointer accent-accent"
        onChange={(e) => select(Number(e.target.value))}
      />
      <div className="flex justify-between text-xs tabular-nums">
        <span>{signed(-minutes)}</span>
        <span>0</span>
        <span>{signed(minutes)}</span>
      </div>
      <div className="my-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className={button}
          disabled={loading || shift <= -minutes}
          onClick={() => select(shift - 1)}
          aria-label={c.minus}
        >
          −1
        </button>
        <button
          type="button"
          className={button}
          disabled={loading || shift === 0}
          onClick={() => select(0)}
        >
          {c.reset}
        </button>
        <button
          type="button"
          className={button}
          disabled={loading || shift >= minutes}
          onClick={() => select(shift + 1)}
          aria-label={c.plus}
        >
          +1
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {!events.length && <p className="text-sm">{c.none}</p>}
        {events.map((e) => (
          <button
            key={e.kind + e.seconds}
            type="button"
            className={button + " aria-pressed:bg-accent/15"}
            disabled={loading}
            aria-pressed={shift === e.minute}
            onClick={() => select(e.minute)}
          >
            {s[e.kind]} · {stamp(anchor + e.seconds * 1000).slice(11, 19)} →{" "}
            {signed(e.minute)}
          </button>
        ))}
      </div>
      <div className="my-4 flex flex-wrap items-center gap-3 text-sm">
        <label className="grid gap-1">
          {en ? "Local time A" : "දේශීය වේලාව A"}
          <input
            key={target}
            className="w-28 rounded border bg-background p-2"
            placeholder="HH:mm"
            disabled={loading}
            defaultValue={stamp(target).slice(11, 16)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              const value = e.currentTarget.value.trim();
              const options = [];
              for (let m = -minutes; m <= minutes; m++)
                if (stamp(anchor + m * 60000).slice(11, 16) === value)
                  options.push(m);
              if (options.length === 1) select(options[0]);
              else {
                setClockError(true);
                e.currentTarget.value = stamp(target).slice(11, 16);
              }
            }}
          />
        </label>
        {clockError && (
          <p role="alert">
            {en
              ? "Use a unique HH:mm in this range or use the slider."
              : "මෙම පරාසයේ එක් වරක් පමණක් යෙදෙන HH:mm හෝ කාල රේඛාව භාවිත කරන්න."}
          </p>
        )}
        {[shift, ...(extra === null ? [] : [extra])].map((n, i) => (
          <label className="grid gap-1" key={i}>
            {c.selected} {i ? "B" : "A"} (±{minutes} {s.minutes})
            <input
              type="number"
              className="w-28 rounded border bg-background p-2"
              min={-minutes}
              max={minutes}
              step={1}
              value={n}
              disabled={loading}
              onChange={(e) => {
                const v = Math.trunc(Number(e.target.value));
                if (Math.abs(v) > minutes) return;
                if (i) {
                  setExtra(v);
                  setCharts(null);
                } else select(v);
              }}
            />
          </label>
        ))}
        <button
          type="button"
          disabled={loading}
          className={button}
          onClick={() => {
            setCharts(null);
            setExtra(extra === null ? (shift > 0 ? -minutes : minutes) : null);
          }}
        >
          {extra === null ? "+" : "−"} {c.selected} B
        </button>
      </div>
      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          checked={hidden}
          onChange={(e) => setHidden(e.target.checked)}
        />
        {en
          ? "Hide birth details and use relative times in the report"
          : "වාර්තාවේ උපන් විස්තර සඟවා සාපේක්ෂ වේලා පෙන්වන්න"}
      </label>
      {extra !== null && (extra === 0 || extra === shift) && (
        <p role="status">
          {en ? "Choose three different times." : "වෙනස් වේලා තුනක් තෝරන්න."}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={
            loading || !shift || extra === 0 || extra === shift || !!charts
          }
          onClick={compare}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? dict.ui.loading : c.compare}
        </button>
        <button
          type="button"
          className={button}
          disabled={loading}
          onClick={() => window.print()}
        >
          {c.print}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {charts && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {charts.map((chart, i) => {
            const changed = changedSigns(chart, charts);
            return (
              <div key={i}>
                <h4 className="mb-2 text-sm font-bold">
                  {i ? c.selected + (i === 2 ? " B" : " A") : c.base}
                </h4>
                <RasiStyleChart
                  chart={chart}
                  testIdPrefix={"candidate-" + i}
                  changed={changed}
                  ascendantLabel={s.lagna}
                  showHouseNumbers
                />
              </div>
            );
          })}
        </div>
      )}
      {charts && (
        <section data-testid="chart-comparison" className="mt-4">
          <h3 className="font-bold">{c.heading}</h3>
          {times}
          <Comparison charts={charts} />
        </section>
      )}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold">{c.preview}</summary>
        <div className="mt-3">{report}</div>
      </details>
      {createPortal(
        <div className="birth-print hidden">{report}</div>,
        document.body,
      )}
    </div>
  );
}
