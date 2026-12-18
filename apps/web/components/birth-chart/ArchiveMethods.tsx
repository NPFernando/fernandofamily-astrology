"use client";
import {useState} from "react";
import {useLocale} from "@/lib/locale-context";
import {nakshatraName} from "@/lib/i18n";

const cases=[
  {date:"1962-01-16",id:"17-1",star:3,times:["11:18","08:38","11:07"]},
  {date:"1982-09-02",id:"24-1",star:23,times:["22:13","19:27","22:02"]},
];
export function ArchiveMethods(){
  const {locale}=useLocale();
  const en=locale==="en";
  const [minute,setMinute]=useState(600);
  const hhmm=String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
  return <section className="my-6 space-y-3 rounded-xl border border-accent/25 p-4">
    <h2 className="text-lg font-bold">{en?"Compare historical methods":"පැරණි ගණනය කිරීම් සසඳන්න"}</h2>
    <p>{en?"Two further British Library catalogue dates. Birth times are unconfirmed. Move the example clock to see the Moon’s star under each ayanamsa. Times show the first whole minute of the new star.":"බ්‍රිතාන්‍ය පුස්තකාල නාමාවලියේ තවත් දින දෙකකි. උපන් වේලා තහවුරු කර නැත. අයනාංශ අනුව නැකත බලන්න. නව නැකතේ පළමු සම්පූර්ණ මිනිත්තුව දක්වා ඇත."}</p>
    <label className="block font-semibold">Asia/Colombo · UTC+05:30 · {hhmm}
      <input className="w-full accent-accent" type="range" min="0" max="1439" value={minute} aria-valuetext={hhmm} onChange={e=>setMinute(Number(e.target.value))}/>
    </label>
    {cases.map(row=><div key={row.id}>
      <a className="font-semibold underline" href={"https://eap.bl.uk/archive-file/EAP1260-"+row.id}>{row.date} · EAP1260/{row.id.replace("-","/")}</a>
      {row.times.map((time,i)=><p key={time} className="flex flex-wrap justify-between gap-1 border-b border-current/10 py-2 text-sm">
        <span>{["Lahiri","Raman","Krishnamurti"][i]} · {time}</span>
        <strong>{nakshatraName(row.star+Number(hhmm>=time),locale)}</strong>
      </p>)}
    </div>)}
    <p className="text-xs">{en?"Swiss Ephemeris estimates only. The historical almanacs were not reconstructed.":"මෙය Swiss Ephemeris ඇස්තමේන්තුවකි. පැරණි ලිත් ප්‍රතිනිර්මාණය කර නැත."}</p>
  </section>;
}
