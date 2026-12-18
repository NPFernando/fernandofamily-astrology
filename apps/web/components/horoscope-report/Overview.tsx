"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale-context";
import {
  getDictionary,
  nakshatraName,
  translateEnum,
  type Locale,
} from "@/lib/i18n";
import { lahiri } from "@/lib/horoscope/engine";
import {
  changesWithin,
  civilDate,
  currentPeriod,
  type Extra,
  type ReportResult,
} from "@/lib/horoscope/analysis";
import { Briefing } from "./Briefing";
import { RasiStyleChart } from "@/components/charts/RasiStyleChart";
import { Reading } from "./Reading";

const button =
  "rounded-lg border border-current/25 p-2 text-sm aria-pressed:bg-accent/15";
export function Overview({ data, now }: { data: ReportResult; now: number }) {
  const { locale, dict } = useLocale();
  const en = locale === "en";
  const { request, identity, chart, dasha } = data;
  const [advanced, setAdvanced] = useState(false);
  const [privateMode, setPrivate] = useState(true);
  const [both, setBoth] = useState(false);
  const [extra, setExtra] = useState<Extra>();
  const [retry, setRetry] = useState(0);
  const [goal, setGoal] = useState(0);
  const [minutes, setMinutes] = useState(15);
  const day = civilDate(now, request.iana_tz);
  useEffect(() => {
    let live = true;
    void lahiri.supplements(request, identity.birth_bird, day).then((value) => {
      if (live) setExtra(value);
    });
    return () => {
      live = false;
    };
  }, [request, identity.birth_bird, retry, day]);
  const languages: Locale[] = both ? [locale, en ? "si" : "en"] : [locale];
  const ready = extra?.d9 && extra.sensitivity;
  return (
    <section className="space-y-4" data-testid="personal-overview">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button
          className={button}
          aria-pressed={!advanced}
          onClick={() => setAdvanced(false)}
        >
          {en ? "Simple" : "සරල"}
        </button>
        <button
          className={button}
          aria-pressed={advanced}
          onClick={() => setAdvanced(true)}
        >
          {en ? "Advanced" : "විස්තරාත්මක"}
        </button>
        <label>
          <input
            type="checkbox"
            checked={both}
            onChange={(e) => setBoth(e.target.checked)}
          />{" "}
          {dict.horoscopeReport.bothLanguages}
        </label>
        <label>
          <input
            type="checkbox"
            checked={privateMode}
            onChange={(e) => setPrivate(e.target.checked)}
          />{" "}
          {en
            ? "Hide birth details in this printout"
            : "මුද්‍රණයේ උපන් විස්තර සඟවන්න"}
        </label>
      </div>
      {!privateMode && (
        <p>
          {request.birth_date} · {request.birth_time} · {request.location_name}{" "}
          · {request.latitude}, {request.longitude} · {request.iana_tz}
        </p>
      )}
      {!extra ? (
        <p role="status">{dict.ui.loading}</p>
      ) : (
        (!ready || !extra.today) && (
          <button
            className={button + " print:hidden"}
            onClick={() => {
              setExtra(undefined);
              setRetry((n) => n + 1);
            }}
          >
            {en
              ? "Some sections unavailable. Retry"
              : "සමහර කොටස් නොමැත. නැවත උත්සාහ කරන්න"}
          </button>
        )
      )}
      {languages.map((lang) => {
        const d = getDictionary(lang);
        const english = lang === "en";
        const planet = (key: string) => translateEnum(d, "horaPlanets", key);
        const sign = (key: string) => translateEnum(d, "rashis", key);
        const period = currentPeriod(dasha.periods, day);
        const major = period?.mahadasha;
        const minor = period?.antardasha;
        return (
          <div key={lang} className="space-y-4" lang={lang}>
            {extra && (
              <Briefing
                data={data}
                extra={extra}
                now={now}
                lang={lang}
                privateMode={privateMode}
                goal={goal}
                onGoal={setGoal}
                controls={lang === locale}
                minutes={minutes}
                setMinutes={setMinutes}
              />
            )}
            <section className="break-inside-avoid space-y-3 rounded-2xl border border-accent/30 bg-accent/5 p-4">
              <h2 className="text-lg font-bold">
                {english ? "My horoscope" : "මගේ කේන්දරය"} · {lahiri.name}
              </h2>
              <p>
                {d.sensitivity.lagna} · {sign(chart.ascendant_rashi_key)} —{" "}
                {d.birthNakshatra.moonRashi} · {sign(identity.moon_rashi.key)}
              </p>
              <p>
                {nakshatraName(identity.nakshatra.index, lang)} ·{" "}
                {d.sensitivity.pada} {identity.nakshatra.pada} ·{" "}
                {translateEnum(d, "birds", identity.birth_bird)} ·{" "}
                {translateEnum(d, "paksha", identity.paksha)}
              </p>
              {major && (
                <p>
                  {d.horoscopeReport.currentMahadasha} · {planet(major.key)}{" "}
                  {minor &&
                    " / " +
                      d.horoscopeReport.currentAntardasha +
                      " · " +
                      planet(minor.key)}
                </p>
              )}
              {extra?.sensitivity && (
                <div>
                  <strong>
                    {d.sensitivity.title} · ±{minutes} {d.sensitivity.minutes}
                  </strong>
                  {(["lagna", "nakshatra", "pada"] as const).map((kind) => {
                    const row = extra.sensitivity?.[kind];
                    return row ? (
                      <p key={kind}>
                        {d.sensitivity[kind]} ·{" "}
                        {changesWithin(row, minutes)
                          ? d.sensitivity.changes
                          : d.sensitivity.stable}{" "}
                        ±{minutes} {d.sensitivity.minutes} · −
                        {Math.ceil(row.seconds_since / 60)} / +
                        {Math.ceil(row.seconds_until / 60)}{" "}
                        {d.sensitivity.minutes}
                      </p>
                    ) : (
                      <p key={kind}>{d.sensitivity.polar}</p>
                    );
                  })}
                </div>
              )}
              <p className="break-words text-xs">
                {english
                  ? "Estimates use the Lahiri sidereal zodiac. Times show proximity to a change, not certainty of birth time."
                  : "ලාහිරි නිරයන රාශි චක්‍රය භාවිත කර ඇත. වෙනසට ඇති කාලය උපන් වේලාවේ නිරවද්‍යතාව තහවුරු නොකරයි."}{" "}
                · astrology.fernandofamily.com/{lang}/methodology
              </p>
            </section>
            <Reading
              chart={chart}
              identity={identity}
              lang={lang}
              advanced={advanced}
            />
            {both && lang !== locale && extra?.d9 && (
              <div className="text-sm">
                <h3 className="font-semibold">
                  {d.birthChart.chartTitle} / D9
                </h3>
                {chart.placements.map((p) => {
                  const division = extra.d9?.placements.find(
                    (g) => g.key === p.key,
                  );
                  return (
                    <p key={p.key}>
                      {planet(p.key)} · {sign(p.rashi_key)} /{" "}
                      {division ? sign(division.rashi_key) : d.ui.none}
                    </p>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {extra?.d9 && (
        <section className="break-inside-avoid">
          <h3 className="mb-2 font-bold">
            {dict.horoscopeReport.navamsaHeading}
          </h3>
          <RasiStyleChart
            chart={extra.d9}
            testIdPrefix="overview-d9"
            ascendantLabel={dict.sensitivity.lagna}
            showHouseNumbers
          />
        </section>
      )}
      <section className="hidden print:block print:break-before-page">
        <h3 className="font-bold">
          {languages
            .map((l) => getDictionary(l).horoscopeReport.dashaTitle)
            .join(" / ")}
        </h3>
        {dasha.periods.map((p) => (
          <div key={p.key} className="mt-3 break-inside-avoid">
            <strong>
              {languages
                .map((l) =>
                  translateEnum(getDictionary(l), "horaPlanets", p.key),
                )
                .join(" / ")}{" "}
              · {p.start_date} – {p.end_date}
            </strong>
            <div className="grid grid-cols-3 gap-1 text-xs">
              {p.antardashas.map((a) => (
                <p key={a.key}>
                  {languages
                    .map((l) =>
                      translateEnum(getDictionary(l), "horaPlanets", a.key),
                    )
                    .join(" / ")}{" "}
                  · {a.start_date}
                </p>
              ))}
            </div>
          </div>
        ))}
      </section>
    </section>
  );
}
