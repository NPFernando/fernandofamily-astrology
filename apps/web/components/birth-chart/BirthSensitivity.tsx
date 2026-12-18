"use client";

import { useState } from "react";
import { BirthTimeline } from "./BirthTimeline";
import { useLocale } from "@/lib/locale-context";
import { nakshatraName, translateEnum } from "@/lib/i18n";
import {
  birthCalculationError, fetchSensitivity, type BirthChartRequest, type Sensitivity,
} from "@/lib/api-client";

function duration(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, "0")).join(":");
}

export function BirthSensitivity({ request }: { request: BirthChartRequest }) {
  const { dict, locale } = useLocale();
  const copy = dict.sensitivity;
  const [result, setResult] = useState<Sensitivity | null>(null);
  const [minutes, setMinutes] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function calculate() {
    setLoading(true);
    setError("");
    try {
      setResult(await fetchSensitivity(request));
    } catch (e) {
      setError(birthCalculationError(e, dict.ui));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-accent/30 bg-accent/5 p-4 sm:p-5" data-testid="sensitivity">
      <h2 className="text-lg font-bold">{copy.title}</h2>
      {!result && (
        <button type="button" onClick={calculate} disabled={loading}
          className="mt-3 rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent">
          {loading ? dict.ui.loading : copy.action}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
      {result && (
        <>
          <p className="mt-1 break-words text-sm tabular-nums">{request.birth_date} · {request.birth_time} · {request.iana_tz}</p>
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-semibold">{copy.range}</legend>
            <div className="flex flex-wrap gap-2">
              {[5, 15, 30, 60, 120].map((n) => (
                <button key={n} type="button" aria-pressed={minutes === n} onClick={() => setMinutes(n)}
                  className={`rounded-full border px-3 py-2 text-sm font-semibold ${minutes === n ? "border-accent bg-accent text-white" : "border-current/25"}`}>
                  ±{n} {copy.minutes}
                </button>
              ))}
            </div>
          </fieldset>
          <BirthTimeline key={minutes} request={request} result={result} minutes={minutes} />
          <p className="my-3 text-sm">{copy.note}</p>
          <div aria-live="polite" className="grid gap-3 lg:grid-cols-3">
            {(["lagna", "nakshatra", "pada"] as const).map((kind) => {
              const row = result[kind];
              if (!row) return <p key={kind}>{copy.polar}</p>;
              const label = (value: string) => kind === "lagna" ? translateEnum(dict, "rashis", value)
                : kind === "nakshatra" ? nakshatraName(Number(value), locale) : value;
              const earlier = row.seconds_since < minutes * 60;
              const later = row.seconds_until <= minutes * 60;
              return (
                <article key={kind} data-testid={`interval-${kind}`}
                  className="min-w-0 rounded-xl border border-black/10 bg-white/60 p-4 dark:border-white/15 dark:bg-black/20">
                  <h3 className="text-sm font-semibold">{copy[kind]}</h3>
                  <p className="mt-1 text-xl font-bold">{label(row.current)}</p>
                  <p className="mt-1 text-sm font-semibold">{earlier || later ? copy.changes : copy.stable} ±{minutes} {copy.minutes}</p>
                  {([true, false] as const).map((before) => {
                    const at = before ? row.starts_at : row.ends_at;
                    const active = before ? earlier : later;
                    return (
                      <div key={at} className={`mt-3 border-l-2 pl-3 text-sm ${active ? "border-accent bg-accent/10 py-2" : "border-current/20"}`}>
                        <p className="font-semibold">{before ? copy.previous : copy.next}</p>
                        <p>{label(before ? row.previous : row.current)} → {label(before ? row.current : row.following)}</p>
                        <time dateTime={at} className="block tabular-nums">{at.slice(0, 10)} {at.slice(11, 19)} UTC{at.slice(19).replace("Z", "+00:00")}</time>
                        <p className="text-xs tabular-nums">{duration(before ? row.seconds_since : row.seconds_until)} {before ? copy.earlier : copy.later}</p>
                      </div>
                    );
                  })}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
