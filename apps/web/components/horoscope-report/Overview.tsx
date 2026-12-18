"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale-context";
import { getDictionary, nakshatraName, translateEnum, type Locale } from "@/lib/i18n";
import { fetchNavamsaChart, fetchSensitivity, fetchWindows, type BirthChart, type BirthNakshatraResponse, type BirthChartRequest, type DashaTimeline, type Sensitivity, type NavamsaChart, type WindowsResponse } from "@/lib/api-client";
import { RasiStyleChart } from "@/components/charts/RasiStyleChart";
import { Reading } from "./Reading";

type Data = {request:BirthChartRequest;chart:BirthChart;identity:BirthNakshatraResponse;dasha:DashaTimeline};
type Extra = {d9?:NavamsaChart; sensitivity?:Sensitivity; today?:WindowsResponse};
const button="rounded-lg border border-current/25 p-2 text-sm aria-pressed:bg-accent/15";
export function Overview({data}:{data:Data}) {
  const {locale,dict}=useLocale();
  const en=locale==="en";
  const {request,identity,chart,dasha}=data;
  const [advanced,setAdvanced]=useState(false);
  const [privateMode,setPrivate]=useState(true);
  const [both,setBoth]=useState(false);
  const [extra,setExtra]=useState<Extra>();
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let live=true;
    const {latitude,longitude,location_name,iana_tz}=request;
    const target_date=new Intl.DateTimeFormat("sv-SE",{timeZone:iana_tz}).format(new Date());
    void Promise.all([
      fetchNavamsaChart(request).catch(()=>undefined),
      fetchSensitivity(request).catch(()=>undefined),
      fetchWindows({latitude,longitude,location_name,iana_tz,method:"bird",bird:identity.birth_bird,
        days:1,min_effect:"good",target_date,target_time:"12:00:00"}).catch(()=>undefined),
    ]).then(([d9,sensitivity,today])=>{if(live)setExtra({d9,sensitivity,today})});
    return ()=>{live=false};
  },[request,identity.birth_bird,retry]);
  const languages:Locale[]=both?[locale,en?"si":"en"]:[locale];
  const ready=extra?.d9 && extra.sensitivity;
  return <section className="space-y-4" data-testid="personal-overview">
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <button className={button} aria-pressed={!advanced} onClick={()=>setAdvanced(false)}>{en?"Simple":"සරල"}</button>
      <button className={button} aria-pressed={advanced} onClick={()=>setAdvanced(true)}>{en?"Advanced":"විස්තරාත්මක"}</button>
      <label><input type="checkbox" checked={both} onChange={e=>setBoth(e.target.checked)}/> {dict.horoscopeReport.bothLanguages}</label>
      <label><input type="checkbox" checked={privateMode} onChange={e=>setPrivate(e.target.checked)}/> {en?"Hide birth details in this printout":"මුද්‍රණයේ උපන් විස්තර සඟවන්න"}</label>
    </div>
    {!privateMode && <p>{request.birth_date} · {request.birth_time} · {request.location_name} · {request.latitude}, {request.longitude} · {request.iana_tz}</p>}
    {!extra ? <p role="status">{dict.ui.loading}</p> : (!ready || !extra.today) && <button className={button+" print:hidden"} onClick={()=>{setExtra(undefined);setRetry(n=>n+1)}}>{en?"Some sections unavailable. Retry":"සමහර කොටස් නොමැත. නැවත උත්සාහ කරන්න"}</button>}
    {languages.map(lang=>{
      const d=getDictionary(lang);
      const english=lang==="en";
      const planet=(key:string)=>translateEnum(d,"horaPlanets",key);
      const sign=(key:string)=>translateEnum(d,"rashis",key);
      const day=extra?.today?.from_date;
      const major=day && dasha.periods.find(p=>p.start_date<=day && p.end_date>day);
      const minor=major && major.antardashas.find(p=>p.start_date<=day && p.end_date>day);
      return <div key={lang} className="space-y-4" lang={lang}>
        <section className="break-inside-avoid space-y-3 rounded-2xl border border-accent/30 bg-accent/5 p-4">
          <h2 className="text-lg font-bold">{english?"My horoscope":"මගේ කේන්දරය"} · Lahiri</h2>
          <p>{d.sensitivity.lagna} · {sign(chart.ascendant_rashi_key)} — {d.birthNakshatra.moonRashi} · {sign(identity.moon_rashi.key)}</p>
          <p>{nakshatraName(identity.nakshatra.index,lang)} · {d.sensitivity.pada} {identity.nakshatra.pada} · {translateEnum(d,"birds",identity.birth_bird)} · {translateEnum(d,"paksha",identity.paksha)}</p>
          {major && <p>{d.horoscopeReport.currentMahadasha} · {planet(major.key)} {minor && " / "+d.horoscopeReport.currentAntardasha+" · "+planet(minor.key)}</p>}
          {extra?.today && <div><strong>{english?"Favourable periods at birthplace":"උපන් ස්ථානයේ සුබ කාල"} · {day}</strong>
            <p>{extra.today.windows.slice(0,4).map(win=>win.starts_at.slice(11,16)+"–"+win.ends_at.slice(11,16)).join(" · ") || d.ui.none}</p></div>}
          {extra?.sensitivity && <div><strong>{d.sensitivity.title} · ±15 {d.sensitivity.minutes}</strong>
            {(["lagna","nakshatra","pada"] as const).map(kind=>{
              const row=extra.sensitivity?.[kind];
              return row?<p key={kind}>{d.sensitivity[kind]} · {row.seconds_since<900||row.seconds_until<=900?d.sensitivity.changes:d.sensitivity.stable} ±15 {d.sensitivity.minutes} · −{Math.ceil(row.seconds_since/60)} / +{Math.ceil(row.seconds_until/60)} {d.sensitivity.minutes}</p>:<p key={kind}>{d.sensitivity.polar}</p>;
            })}</div>}
          <p className="break-words text-xs">{english?"Estimates use the Lahiri sidereal zodiac. Times show proximity to a change, not certainty of birth time.":"ලාහිරි නිරයන රාශි චක්‍රය භාවිත කර ඇත. වෙනසට ඇති කාලය උපන් වේලාවේ නිරවද්‍යතාව තහවුරු නොකරයි."} · astrology.fernandofamily.com/{lang}/methodology</p>
        </section>
        <Reading chart={chart} identity={identity} lang={lang} advanced={advanced}/>
        {both && lang!==locale && extra?.d9 && <div className="text-sm">
          <h3 className="font-semibold">{d.birthChart.chartTitle} / D9</h3>
          {chart.placements.map(p=>{
            const division=extra.d9?.placements.find(g=>g.key===p.key);
            return <p key={p.key}>{planet(p.key)} · {sign(p.rashi_key)} / {division ? sign(division.rashi_key) : d.ui.none}</p>;
          })}
        </div>}
      </div>;
    })}
    {extra?.d9 && <section className="break-inside-avoid">
      <h3 className="mb-2 font-bold">{dict.horoscopeReport.navamsaHeading}</h3>
      <RasiStyleChart chart={extra.d9} testIdPrefix="overview-d9" ascendantLabel={dict.sensitivity.lagna} showHouseNumbers/>
    </section>}
    <section className="hidden print:block print:break-before-page">
      <h3 className="font-bold">{languages.map(l=>getDictionary(l).horoscopeReport.dashaTitle).join(" / ")}</h3>
      {dasha.periods.map(p=><div key={p.key} className="mt-3 break-inside-avoid">
        <strong>{languages.map(l=>translateEnum(getDictionary(l),"horaPlanets",p.key)).join(" / ")} · {p.start_date} – {p.end_date}</strong>
        <div className="grid grid-cols-3 gap-1 text-xs">{p.antardashas.map(a=><p key={a.key}>{languages.map(l=>translateEnum(getDictionary(l),"horaPlanets",a.key)).join(" / ")} · {a.start_date}</p>)}</div>
      </div>)}
    </section>
  </section>;
}
