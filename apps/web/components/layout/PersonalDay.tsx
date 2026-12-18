"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocalVault } from "@/components/LocalVaultProvider";
import { useLocale } from "@/lib/locale-context";
import { useSessionProbe } from "@/lib/use-session-probe";
import { translateEnum } from "@/lib/i18n";
import { fetchSchedule, type ScheduleResponse } from "@/lib/api-client";
import { scheduleRequestFromProfile } from "@/lib/family-almanac";
import { listProfiles, markProfileUsed, updateProfile, type SavedProfile } from "@/lib/profiles";
import { derivedIdentitySeedFor, setEphemeralDerivedIdentitySeed } from "@/lib/pancha-schedule-state";

const colombo = { name: "Colombo", latitude: 6.9271, longitude: 79.8612, iana_tz: "Asia/Colombo" };
const button = "min-h-11 rounded-xl border border-accent/40 px-4 py-2 text-sm font-semibold hover:bg-accent/10";

export function PersonalDay({ date }: { date: string }) {
  const { locale, dict } = useLocale();
  const copy = dict.personalDay;
  const probe = useSessionProbe();
  const signedIn = Boolean(probe.user?.email);
  const { unlocked, update } = useLocalVault();
  const router = useRouter();
  const [people, setPeople] = useState<SavedProfile[]>([]);
  const [id, select] = useState("");
  const [editing, edit] = useState(false);
  const [error, fail] = useState(false);
  const [busy, pending] = useState(false);
  const person = people.find(p => p.id === id);

  useEffect(() => {
    let current = true;
    if (probe.loaded) listProfiles(signedIn).then(rows => {
      if (current) setPeople(rows);
    }).catch(() => { if (current) fail(true); });
    return () => { current = false; };
  }, [probe.loaded, signedIn]);

  async function rename(label: string) {
    if (!person || !label.trim()) return;
    pending(true);
    fail(false);
    try {
      const { bird, nakshatra_index, paksha, moon_rashi_index } = person;
      const saved = await updateProfile(signedIn, person.id, {
        label: label.trim(), bird, nakshatra_index, paksha, moon_rashi_index,
      });
      if (!saved) throw new Error();
      setPeople(rows => rows.map(p => p.id === saved.id ? saved : p));
      edit(false);
    } catch { fail(true); } finally { pending(false); }
  }

  async function open(path: string, schedule: ScheduleResponse) {
    if (!person) return;
    const { nakshatra_index, paksha, moon_rashi_index } = person;
    const seed = derivedIdentitySeedFor({ bird: schedule.birth_bird, nakshatra_index, paksha, moon_rashi_index });
    pending(true);
    try {
      if (unlocked) await update(data => ({ ...data, derivedIdentitySeed: seed }));
      else setEphemeralDerivedIdentitySeed(seed);
      markProfileUsed(person.id);
      router.push("/" + locale + "/" + path);
    } catch { fail(true); } finally { pending(false); }
  }

  return (
    <section aria-labelledby="personal-day" className="rounded-2xl border border-accent/30 p-5 sm:p-6">
      <h2 id="personal-day" className="text-xl font-bold">{copy.title}</h2>
      <p className="my-2 text-sm leading-relaxed">{copy.hint}</p>
      <div className="flex flex-wrap items-center gap-2">
        {people.length > 0 && <select className={button + " max-w-full bg-background"} aria-label={dict.ui.savedProfiles}
          disabled={busy} value={id} onChange={e => { select(e.target.value); edit(false); fail(false); }}>
          <option value="">{copy.choose}</option>
          {people.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>}
        {person && !editing && <button className={button} onClick={() => edit(true)}>{copy.rename}</button>}
        <Link className="py-3 text-sm font-semibold underline underline-offset-4" href={`/${locale}/birth-nakshatra`}>{copy.create} →</Link>
      </div>
      {person && editing && <form className="mt-3 flex flex-wrap gap-2" onSubmit={e => {
        e.preventDefault();
        void rename(String(new FormData(e.currentTarget).get("label")));
      }}>
        <input required pattern=".*\S.*" maxLength={40} className={button + " min-w-0 bg-background"} name="label" aria-label={dict.ui.profileLabelPrompt} defaultValue={person.label} />
        <button disabled={busy} className={button}>{copy.save}</button>
        <button disabled={busy} className={button} type="button" onClick={() => edit(false)}>{copy.cancel}</button>
      </form>}
      {error && <p role="alert">{dict.ui.error}</p>}
      {person && <Reading key={id + date} person={person} date={date} open={open} busy={busy} />}
    </section>
  );
}

function Reading({ person, date, open, busy }: {
  person: SavedProfile; date: string; busy: boolean; open: (path: string, schedule: ScheduleResponse) => void;
}) {
  const { dict, locale } = useLocale();
  const [schedule, set] = useState<ScheduleResponse | null>();
  useEffect(() => {
    let current = true;
    const request = scheduleRequestFromProfile(person, date, colombo);
    if (request) fetchSchedule({ ...request, target_time: "12:00:00" }).then(s => { if (current) set(s); }).catch(() => { if (current) set(null); });
    return () => { current = false; };
  }, [person, date]);
  if (!schedule) return <p role="status">{schedule === null ? dict.ui.error : dict.ui.loading}</p>;
  const times = schedule.major_periods.flatMap(m => m.sub_periods)
    .filter(s => s.effect === "very_good" || s.effect === "good")
    .sort((a, b) => b.rating - a.rating).slice(0, 3).sort((a,b) => a.starts_at.localeCompare(b.starts_at));
  const fmt = new Intl.DateTimeFormat(locale, { timeZone: colombo.iana_tz, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return <div className="mt-3 border-t border-accent/20 pt-4" aria-live="polite">
    <h3 className="font-semibold">{dict.ui.birthBird} · {translateEnum(dict, "birds", schedule.birth_bird)}</h3>
    <p className="mt-2 text-sm">{dict.personalDay.windows}</p>
    <ul className="my-3 grid gap-2 sm:grid-cols-3">
      {times.map(s => <li key={s.id} className="rounded-xl bg-accent/10 p-3 text-sm tabular-nums">
        <strong className="block">{translateEnum(dict, "effects", s.effect)}</strong>
        {fmt.formatRange(new Date(s.starts_at), new Date(s.ends_at))}
      </li>)}
    </ul>
    {!times.length && <p>{dict.ui.none}</p>}
    <div className="flex flex-wrap gap-2">
      <button disabled={busy} className={button} onClick={() => open("daily-guide", schedule)}>{dict.horoscopeReport.openDailyGuide} →</button>
      <button disabled={busy} className={button} onClick={() => open("pancha-pakshi", schedule)}>{dict.horoscopeReport.openPanchaPakshi} →</button>
    </div>
  </div>;
}
