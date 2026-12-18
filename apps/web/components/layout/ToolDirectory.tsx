"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/locale-context";
import { enabledFeatures } from "@/lib/feature-registry";
import { resolveKey } from "@/lib/i18n";

const groups = [
  ["/daily-guide","/pancha-pakshi","/panchanga"],
  ["/birth-chart","/horoscope-report","/birth-nakshatra","/dasha","/divisional-charts"],
  ["/family-almanac","/compatibility","/porondam"],
  ["/moon-calendar","/muhurta"],
  ["/methodology","/about","/roadmap"],
];
const tools = enabledFeatures();
const pinKey = "ffa.tool-pins";
const recentKey = "ffa.recent-tools";
function read(key: string): string[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return tools.filter(t => Array.isArray(data) && data.includes(t.route))
      .map(t => t.route).sort((a,b) => data.indexOf(a)-data.indexOf(b));
  } catch { return []; }
}
function remember(key: string, value: string[]) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage optional */ }
}

export function ToolDock() {
  const { locale } = useLocale();
  const path = usePathname();
  useEffect(() => {
    const route = path.slice(3);
    if (tools.some(t => t.route === route))
      remember(recentKey, [route, ...read(recentKey).filter(r => r !== route)].slice(0,4));
  }, [path]);
  const labels = locale === "en" ? ["Home","Today","Chart","Report","Family"] : ["මුල","අද","කේන්දරය","වාර්තාව","පවුල"];
  return <div className="h-16 sm:hidden print:hidden">
    <nav aria-label={locale === "en" ? "Quick tools" : "කෙටි මං"} className="fixed inset-x-0 bottom-0 z-30 flex border-t border-accent/25 bg-background pb-[env(safe-area-inset-bottom)] shadow-lg">
      {["","/daily-guide","/birth-chart","/horoscope-report","/family-almanac"].map((r,i) =>
        <Link key={r} href={`/${locale}${r}`} prefetch={false} aria-current={path === "/"+locale+r ? "page" : undefined}
          className="flex min-h-12 flex-1 items-center justify-center text-xs font-semibold aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent">{labels[i]}</Link>)}
    </nav>
  </div>;
}

export function ToolDirectory({children}: {children: ReactNode[]}) {
  const { locale, dict } = useLocale();
  const en = locale === "en";
  const [query,setQuery] = useState("");
  const [pins,setPins] = useState<string[]>([]);
  const [recent,setRecent] = useState<string[]>([]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only preferences
    setPins(read(pinKey));
    setRecent(read(recentKey));
  }, []);
  const labels = en ? ["Today","My horoscope","Family","Explore","Learn"] : ["අද","මගේ කේන්දරය","පවුල","ගවේෂණය","ඉගෙන ගන්න"];
  const list = [...tools.map((t,i) => ({route:t.route,title:resolveKey(dict,t.titleKey), body:resolveKey(dict,t.descriptionKey), card:children[i]})),
    ...groups[4].map((route,i)=>({route,title:(en?["Methodology","About","Roadmap"]:["ගණනය කරන ආකාරය","අප ගැන","ඉදිරි සැලසුම්"])[i],body:"",card:null}))];
  const matches = list.filter(t => [t.title,t.route,t.body,t.route === "/birth-chart" ? "timeline sensitivity lagna comparison උපන් වේලාව" : ""].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section aria-label={dict.ui.availableTools} id="tools" className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">{dict.ui.availableTools}</h2>
      <input className="min-w-0 rounded-xl border border-current/25 bg-background p-3" type="search" aria-label={dict.ui.availableTools}
        placeholder={en?"Search tools":"මෙවලම් සොයන්න"} value={query} onChange={e=>setQuery(e.target.value)}/>
    </div>
    {[pins,recent].map((routes,i)=>routes.length>0 && !query && <div key={i} className="flex flex-wrap gap-2 text-sm">
      <strong>{(en?["Favourites","Recent"]:["ප්‍රියතම","මෑත"])[i]}</strong>
      {routes.map(route=><Link className="underline" key={route} href={"/"+locale+route}>{list.find(t=>t.route===route)?.title}</Link>)}
      {i===1 && <button onClick={()=>{remember(recentKey,[]);setRecent([])}}>{en?"Clear":"මකන්න"}</button>}
    </div>)}
    {!matches.length && <p role="status">{en?"No matching tools":"ගැළපෙන මෙවලම් නැත"}</p>}
    {groups.map((_,i)=>{
      const items=matches.filter(t=>{const group=groups.findIndex(g=>g.includes(t.route));return (group<0?3:group)===i});
      return items.length>0 && <details key={i} open className="rounded-xl border border-current/15 p-3">
        <summary className="cursor-pointer font-semibold text-accent">{labels[i]} · {items.length}</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(t=><div className="relative min-w-0" key={t.route}>
          {t.card || <Link href={"/"+locale+t.route} className="underline">{t.title}</Link>}
          {t.card && <button type="button" className="absolute right-1 top-1 rounded-full bg-background p-2 text-lg text-accent shadow" aria-pressed={pins.includes(t.route)}
            aria-label={(en?"Favourite ":"ප්‍රියතම ")+t.title} onClick={()=>{
              const value=pins.includes(t.route)?pins.filter(r=>r!==t.route):[...pins,t.route];
              remember(pinKey,value);setPins(value);
            }}>{pins.includes(t.route)?"★":"☆"}</button>}
        </div>)}</div>
      </details>
    })}
  </section>;
}
