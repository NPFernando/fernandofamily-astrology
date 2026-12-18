"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useLocale } from "@/lib/locale-context";
import type { LocationValue } from "@/components/pancha-pakshi/LocationPicker";

type Entry = {date:string; time:string; place:LocationValue};
type Pending = Entry & {path:string};
const Context = createContext<{pending: Pending|null; save:(v:Pending|null)=>void} | null>(null);
export function TransferProvider({children}:{children:ReactNode}) {
  const [pending,save]=useState<Pending|null>(null);
  useEffect(()=>{
    if(!pending)return;
    const clear=()=>save(null);
    const timer=setTimeout(clear,120000);
    window.addEventListener("pagehide",clear);
    return ()=>{clearTimeout(timer);window.removeEventListener("pagehide",clear)};
  },[pending]);
  return <Context.Provider value={{pending,save}}>{children}</Context.Provider>;
}
export function ContinueWith({entry}:{entry:Entry}) {
  const {locale,dict}=useLocale();
  const path=usePathname();
  const router=useRouter();
  const state=useContext(Context);
  if(!state)return null;
  return <div className="space-y-2 print:hidden">
    <p className="text-xs">{locale==="en"?"Carry these details to another tool for two minutes in this tab.":"මෙම පටිත්තේ මිනිත්තු දෙකකට තොරතුරු වෙනත් මෙවලමකට ගෙන යන්න."}</p>
    <div className="flex flex-wrap gap-3">{[["birth-chart",dict.birthChart.title],["horoscope-report",dict.horoscopeReport.title]].map(([route,label])=>{
      const target="/"+locale+"/"+route;
      return path===target?null:<button type="button" className="text-sm font-semibold text-accent underline" key={route}
        onClick={()=>{state.save({...entry,path:target});router.push(target)}}>{label} →</button>
    })}</div>
  </div>;
}
export function AcceptBirth({apply}:{apply:(v:Entry)=>void}) {
  const {locale}=useLocale();
  const state=useContext(Context);
  const path=usePathname();
  if(!state?.pending || state.pending.path!==path)return null;
  const value=state.pending;
  return <div className="flex gap-4 rounded-xl border border-accent p-4 print:hidden">
    <button type="button" className="font-bold text-accent" onClick={()=>{apply(value);state.save(null)}}>{locale==="en"?"Use temporary birth details":"තාවකාලික උපන් තොරතුරු භාවිත කරන්න"}</button>
    <button type="button" onClick={()=>state.save(null)}>{locale==="en"?"Discard":"ඉවත් කරන්න"}</button>
  </div>;
}
