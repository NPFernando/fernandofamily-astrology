"use client";

import { getDictionary, translateEnum, type Locale } from "@/lib/i18n";
import {
  changesWithin,
  crossCheck,
  currentPeriod,
  kinds,
  upcoming,
  type Extra,
  type ReportResult,
} from "@/lib/horoscope/analysis";

const plans = {
  en: [
    [
      "Focused work",
      "Choose a single deliverable. Put the materials in front of you, silence interruptions and leave five minutes to review.",
    ],
    [
      "A conversation",
      "Write down your main question, a concrete example and the next step you want to agree on.",
    ],
    [
      "A journey",
      "Check the route and departure time. Pack the essentials and allow a buffer for delays.",
    ],
    [
      "Family plans",
      "Confirm who is available, assign one person to each task and agree on a fallback time.",
    ],
  ],
  si: [
    [
      "ඉලක්කගත වැඩ",
      "එක් ප්‍රතිඵලයක් තෝරා අවශ්‍ය දෑ සූදානම් කරන්න. බාධා අඩු කර සමාලෝචනයට මිනිත්තු පහක් වෙන් කරන්න.",
    ],
    [
      "සාකච්ඡාවක්",
      "ප්‍රධාන ප්‍රශ්නය, උදාහරණයක් සහ එකඟ විය යුතු ඊළඟ පියවර ලියා ගන්න.",
    ],
    [
      "ගමනක්",
      "මාර්ගය හා පිටත්වන වේලාව බලන්න. අවශ්‍ය දෑ රැගෙන ප්‍රමාද සඳහා අමතර කාලයක් තබන්න.",
    ],
    [
      "පවුලේ සැලසුම්",
      "සහභාගි විය හැකි අය තහවුරු කර වැඩ බෙදා ගන්න. විකල්ප වේලාවක් තෝරන්න.",
    ],
  ],
};

type Props = {
  data: ReportResult;
  extra: Extra;
  now: number;
  lang: Locale;
  privateMode: boolean;
  minutes: number;
  setMinutes: (n: number) => void;
  goal: number;
  onGoal: (n: number) => void;
  controls: boolean;
};
export function Briefing({
  data,
  extra,
  now,
  lang,
  privateMode,
  goal,
  onGoal,
  controls,
  minutes,
  setMinutes,
}: Props) {
  const en = lang === "en";
  const d = getDictionary(lang);

  const issues = crossCheck(data, extra);
  const windows = upcoming(extra.today?.windows ?? [], now);
  const next = windows[0];
  const { iana_tz } = data.request;
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: iana_tz }).format(
    now,
  );
  const period = currentPeriod(data.dasha.periods, day);
  const affected = kinds
    .filter((kind) => changesWithin(extra.sensitivity?.[kind] ?? null, minutes))
    .map((kind) => d.sensitivity[kind]);
  const available = next
    ? Math.floor(
        (Date.parse(next.ends_at) - Math.max(now, Date.parse(next.starts_at))) /
          60000,
      )
    : 0;
  const options = plans[lang];
  return (
    <section
      className="space-y-4 rounded-2xl border border-accent/30 bg-accent/5 p-4 sm:p-5"
      lang={lang}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">
          {en ? "What to know" : "දැනගත යුතු දේ"}
        </h2>
        <span className="text-xs tabular-nums">
          {day} · {en ? "Birthplace time" : "උපන් ස්ථානයේ වේලාව"}{" "}
          {privateMode ? "" : iana_tz}
        </span>
      </header>
      <div className="grid gap-3 md:grid-cols-2 print:grid-cols-2">
        <div className="break-inside-avoid rounded-xl bg-background p-4">
          <h3 className="font-semibold">
            {en
              ? "How much does the time matter?"
              : "උපන් වේලාව කොතරම් බලපායිද?"}
          </h3>
          <p className="mt-2 text-sm">
            {!extra.sensitivity
              ? d.ui.error
              : affected.length
                ? (en ? "Could change" : "වෙනස් විය හැක") +
                  " (±" +
                  minutes +
                  " " +
                  d.sensitivity.minutes +
                  ") · " +
                  affected.join(", ")
                : (en
                    ? "Available values stay the same"
                    : "ලබාගත හැකි අගයන් වෙනස් නොවේ") +
                  " (±" +
                  minutes +
                  " " +
                  d.sensitivity.minutes +
                  ")"}
          </p>
          {extra.sensitivity && !extra.sensitivity.lagna && (
            <p>{d.sensitivity.polar}</p>
          )}
          <p className="mt-2 text-sm">
            {issues.length || affected.length
              ? en
                ? "Check the original birth record, clock convention and town before relying on the affected placements."
                : "අදාළ පිහිටීම් භාවිතයට පෙර උපන් වාර්තාව, වේලා ක්‍රමය හා නගරය තහවුරු කරන්න."
              : en
                ? "A stable range cannot confirm the recorded birth time."
                : "අගයන් ස්ථාවර වුවත් උපන් වේලාව නිවැරදි බව තහවුරු නොවේ."}
          </p>
          {controls && (
            <div className="mt-3 flex flex-wrap gap-2 print:hidden">
              {[5, 15, 30, 60].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={minutes === n}
                  className="rounded-full border border-accent/30 px-3 py-2 text-xs aria-pressed:bg-accent aria-pressed:text-white"
                  onClick={() => setMinutes(n)}
                >
                  ±{n}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="break-inside-avoid rounded-xl bg-background p-4">
          <h3 className="font-semibold">
            {en ? "Next traditional timing" : "ඊළඟ සාම්ප්‍රදායික සුබ වේලාව"}
          </h3>
          {next ? (
            <>
              <p className="mt-2 text-lg font-bold tabular-nums">
                {Date.parse(next.starts_at) <= now
                  ? en
                    ? "Now"
                    : "දැන්"
                  : next.starts_at.slice(11, 16)}{" "}
                – {next.ends_at.slice(11, 16)}
              </p>
              <p className="text-sm">
                {next.starts_at.slice(0, 10)}
                {next.starts_at.slice(0, 10) !== next.ends_at.slice(0, 10)
                  ? " → " + next.ends_at.slice(0, 10)
                  : ""}{" "}
                · {available} {d.sensitivity.minutes}
              </p>
              <p className="mt-2 text-sm">
                {available < 20
                  ? en
                    ? "This is a short window. Pick one small step or use a later opening."
                    : "කෙටි කාලයකි. කුඩා පියවරක් හෝ පසුව ලැබෙන අවස්ථාවක් තෝරන්න."
                  : en
                    ? "Allow time to set up and finish before the window ends."
                    : "සූදානමටත් අවසන් කිරීමටත් කාලය වෙන් කරන්න."}
              </p>
              <p className="mt-2 text-xs">
                {windows
                  .slice(1, 3)
                  .map(
                    (w) =>
                      w.starts_at.slice(5, 10) +
                      " " +
                      w.starts_at.slice(11, 16) +
                      "–" +
                      w.ends_at.slice(11, 16),
                  )
                  .join(" · ")}
              </p>
            </>
          ) : (
            <p>{extra.today ? d.ui.none : d.ui.error}</p>
          )}
          {period?.antardasha && (
            <p className="mt-2 text-xs">
              {d.horoscopeReport.currentAntardasha} ·{" "}
              {translateEnum(d, "horaPlanets", period.antardasha.key)} →{" "}
              {period.antardasha.end_date}
            </p>
          )}
        </div>
      </div>
      <section className="break-inside-avoid">
        <h3 className="font-semibold">
          {en ? "What to prepare" : "සූදානම් කළ යුතු දේ"} · {options[goal][0]}
        </h3>
        {controls && (
          <div className="my-2 flex flex-wrap gap-2 print:hidden">
            {options.map(([title], i) => (
              <button
                type="button"
                key={title}
                aria-pressed={i === goal}
                className="rounded-full border border-current/20 px-3 py-2 text-sm aria-pressed:bg-accent aria-pressed:text-white"
                onClick={() => onGoal(i)}
              >
                {title}
              </button>
            ))}
          </div>
        )}
        <p className="my-2">{options[goal][1]}</p>
        <p className="text-xs">
          {en
            ? "Preparation follows your selected activity. Pancha Pakshi timings are traditional guidance and cannot guarantee an outcome."
            : "සූදානම තෝරාගත් කාර්යය අනුවයි. පංච පක්ෂි වේලා සාම්ප්‍රදායික මඟපෙන්වීමකි. ප්‍රතිඵල සහතික නොකෙරේ."}
        </p>
      </section>
      <p className="text-xs" role={issues.length ? "alert" : undefined}>
        {issues.length
          ? (en
              ? "Calculation differences to review"
              : "පරීක්ෂා කළ යුතු ගණන වෙනස්කම්") +
            " · " +
            issues.join(", ")
          : extra.d9 && extra.sensitivity?.lagna
            ? en
              ? "Moon and Lagna cross-checks agree across D1, D9 and the timing calculator."
              : "D1, D9 සහ වේලා ගණනයේ චන්ද්‍ර හා ලග්න පරීක්ෂා ගැළපේ."
            : en
              ? "Cross-check incomplete"
              : "සැසඳීම අසම්පූර්ණයි"}
      </p>
    </section>
  );
}
