"use client";

import { PersonalDay } from "./PersonalDay";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchPanchanga, type DailyPanchanga } from "@/lib/api-client";
import { nakshatraName } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";

const timeZone = "Asia/Colombo";
const dateKey = new Intl.DateTimeFormat("sv-SE", { timeZone });

export function Today() {
  const { locale, dict: { overview: labels } } = useLocale();
  const [day, setDay] = useState<DailyPanchanga | null>();
  useEffect(() => {
    let current = "";
    let disposed = false;
    function refresh() {
      const date = dateKey.format(new Date());
      if (current === date) return;
      current = date;
      setDay(undefined);
      fetchPanchanga({
        date, location_name: "Colombo", latitude: 6.9271, longitude: 79.8612, iana_tz: timeZone,
      }).then(data => {
        if (!disposed && date === current) setDay(data);
      }).catch(() => {
        if (!disposed && date === current) setDay(null);
      });
    }
    function reconnect() { current = ""; refresh(); }
    window.addEventListener("online", reconnect);
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => { disposed = true; window.removeEventListener("online", reconnect); window.clearInterval(timer); };
  }, []);

  const clock = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const time = (iso: string) => clock.format(new Date(iso));
  const star = day?.nakshatra[0];
  const rows = [
    [labels.sunrise, day && time(day.sunrise)],
    [labels.sunset, day && time(day.sunset)],
    [labels.star, star && nakshatraName(star.index, locale)],
    [labels.rahu, day && `${time(day.kalams.rahu.starts_at)} – ${time(day.kalams.rahu.ends_at)}`],
  ];

  return (
    <>
    <section className="rounded-2xl border border-amber-300/25 bg-[#10203c] p-5 text-white shadow-lg sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {labels.colombo}
          {day && <span className="ml-3 text-sm font-normal text-amber-200">
            {new Intl.DateTimeFormat(locale, { timeZone, dateStyle: locale === "si" ? "short" : "medium" }).format(new Date(day.sunrise))}
          </span>}
        </h2>
        <Link href={`/${locale}/muhurta`} className="rounded-full bg-amber-200 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-100">{labels.times} →</Link>
      </div>
      {day === null ? <p className="mt-4">{labels.unavailable}</p> :
        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 md:grid-cols-4">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-slate-300">{label}</dt>
              <dd className="mt-1 font-semibold tabular-nums sm:text-lg">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>}
    </section>
    {day && <PersonalDay date={day.date} />}
    </>
  );
}
