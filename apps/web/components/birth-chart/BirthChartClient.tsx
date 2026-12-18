"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale-context";
import { birthCalculationError, fetchBirthChart, type BirthChart as BirthChartData } from "@/lib/api-client";
import {
  DEFAULT_LOCATION,
  LocationPicker,
  useVaultRecentLocation,
  type LocationValue,
} from "@/components/pancha-pakshi/LocationPicker";
import { TargetDateTimeFields } from "@/components/pancha-pakshi/TargetDateTimeFields";
import { BirthChartIcon } from "@/components/icons/features";
import { BirthChartChart } from "@/components/birth-chart/BirthChartChart";
import { BirthSensitivity } from "./BirthSensitivity";
import { AcceptBirth, ContinueWith } from "./Transfer";
import { YogataraTable } from "@/components/birth-chart/YogataraTable";
import { useRecentBirthDetails } from "@/lib/recent-birth-details";
import { ResultExplanation } from "@/components/ui/ResultExplanation";
import { usePrivatePeople } from "@/lib/use-private-people";
import { PrivatePersonPicker } from "@/components/private-people/PrivatePersonPicker";
import { PrivatePersonSaveButton } from "@/components/private-people/PrivatePersonSaveButton";

export function BirthChartClient() {
  const { dict } = useLocale();
  const { recent, saveRecentBirthDetails } = useRecentBirthDetails();
  const privatePeople = usePrivatePeople();
  const [temporary,setTemporary] = useState(false);
  const vaultLocation = useVaultRecentLocation();
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [result, setResult] = useState<BirthChartData | null>(null);
  const [showStars, setShowStars] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Hydrate after mount because recent locations/birth details live in
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate only from the unlocked vault.
    setLocation(vaultLocation ?? DEFAULT_LOCATION);
    if (recent) {

      setBirthDate(recent.birth_date);

      setBirthTime(recent.birth_time);
    }
  }, [recent, vaultLocation]);

  useEffect(() => {
    if (!privatePeople.person) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate form fields when the active encrypted person changes.
    setTemporary(false);
    setBirthDate(privatePeople.person.birth_date);
    setBirthTime(privatePeople.person.birth_time);
    setLocation(privatePeople.person.birthplace);
    setResult(null);
  }, [privatePeople.person]);

  async function savePrivatePerson(label: string) {
    if (!birthDate || !birthTime || !location || !privatePeople.unlocked) return;
    await privatePeople.savePerson({ label, birth_date: birthDate, birth_time: birthTime.length === 5 ? `${birthTime}:00` : birthTime, birthplace: location });
  }

  const canCalculate = birthDate !== "" && birthTime !== "" && location !== null;

  async function calculate() {
    if (!canCalculate) return;
    setLoading(true);
    setError(null);
    try {
      const normalizedTime = birthTime.length === 5 ? `${birthTime}:00` : birthTime;
      const data = await fetchBirthChart({
        birth_date: birthDate,
        birth_time: normalizedTime,
        location_name: location!.name,
        latitude: location!.latitude,
        longitude: location!.longitude,
        iana_tz: location!.iana_tz,
      });
      setResult(data);
      if (!temporary) void saveRecentBirthDetails({ birth_date: birthDate, birth_time: normalizedTime });
    } catch (e) {
      setError(birthCalculationError(e, dict.ui));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="max-w-3xl">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <BirthChartIcon className="text-3xl text-accent" />
          {dict.birthChart.title}
        </h1>
        <p className="mt-1 text-sm leading-relaxed opacity-80 sm:text-base">{dict.birthChart.description}</p>
        <p className="mt-2 text-sm font-medium">{dict.sensitivity.intro}</p>
      </header>
      <AcceptBirth apply={v=>{privatePeople.selectPerson(null);setTemporary(true);setResult(null);setBirthDate(v.date);setBirthTime(v.time);setLocation(v.place)}}/>

      <section
        data-testid="birth-chart-controls"
        className="rounded-xl border border-black/10 bg-white/40 p-4 shadow-sm dark:border-white/10 dark:bg-white/[.04]"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">
          {dict.birthChart.birthDetailsTitle}
        </h2>
        <div className="mt-4 flex flex-col gap-4">
          <PrivatePersonPicker people={privatePeople.people} selectedId={privatePeople.selectedId} unlocked={privatePeople.unlocked} onSelect={privatePeople.selectPerson} onDelete={privatePeople.removePerson} />
          <TargetDateTimeFields
            value={{ date: birthDate, time: birthTime }}
            onChange={(value) => {
              setResult(null);
              setBirthDate(value.date);
              setBirthTime(value.time);
            }}
            dateLabelKey="birthDate"
            timeLabelKey="birthTime"
          />
          <div>
            <p className="mb-2 text-sm opacity-70">{dict.ui.location}</p>
            <LocationPicker value={location} onChange={(value) => {
              setResult(null);
              setLocation(value);
            }} />
          </div>
          <button
            type="button"
            disabled={!canCalculate || loading}
            onClick={calculate}
            className="w-fit rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {loading ? dict.ui.loading : dict.birthChart.calculate}
          </button>
          {privatePeople.unlocked && <PrivatePersonSaveButton disabled={!canCalculate} onSave={savePrivatePerson} />}
        </div>
      </section>

      {canCalculate && location && (
        <BirthSensitivity
          key={JSON.stringify([birthDate, birthTime.slice(0, 5), birthTime.slice(6) || "00", location.latitude, location.longitude, location.iana_tz])}
          request={{
            birth_date: birthDate,
            birth_time: birthTime.length === 5 ? `${birthTime}:00` : birthTime,
            location_name: location.name,
            latitude: location.latitude,
            longitude: location.longitude,
            iana_tz: location.iana_tz,
          }}
        />
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm">
          <p>{error}</p>
        </div>
      )}

      {loading && !result && (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">{dict.ui.loading}</span>
          <div aria-hidden className="flex flex-col gap-3 skeleton-shimmer">
            <div className="aspect-square max-w-md rounded-xl border border-black/10 bg-black/[.04] dark:border-white/10 dark:bg-white/[.06]" />
            <div className="h-40 rounded-xl border border-black/10 bg-black/[.04] dark:border-white/10 dark:bg-white/[.06]" />
          </div>
        </div>
      )}

      {result && location && result.birth_date === birthDate &&
        result.birth_time === (birthTime.length === 5 ? `${birthTime}:00` : birthTime) &&
        result.location.latitude === location.latitude && result.location.longitude === location.longitude &&
        result.location.iana_tz === location.iana_tz && (
        <section data-testid="birth-chart-result" className="flex flex-col gap-3">
          <ContinueWith entry={{date:birthDate,time:birthTime,place:location}}/>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase text-accent">{dict.birthChart.chartTitle}</h2>
            <button
              type="button"
              aria-pressed={showStars}
              data-testid="yogatara-toggle"
              onClick={() => setShowStars((v) => !v)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                showStars
                  ? "bg-accent text-white"
                  : "border border-black/15 bg-white/40 opacity-70 dark:border-white/15 dark:bg-white/[.04]"
              }`}
            >
              {dict.birthChart.starsToggle}
            </button>
          </div>
          <ResultExplanation title={dict.ui.resultGuideTitle} body={dict.ui.resultGuideBody} />
          <BirthChartChart chart={result} showStars={showStars} />
          <YogataraTable rows={result.graha_yogataras} />
        </section>
      )}
    </div>
  );
}
