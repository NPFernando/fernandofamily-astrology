import { getDictionary, nakshatraName, translateEnum, type Locale } from "@/lib/i18n";
import type { BirthChart, BirthNakshatraResponse } from "@/lib/api-client";

const houses = {
  en: ["self and appearance","speech and resources","initiative and siblings","home and roots","learning and creativity","service and routines","partnerships","change and shared resources","beliefs and travel","work and responsibility","friends and aspirations","rest and retreat"],
  si: ["ස්වභාවය හා පෙනුම","කථාව හා සම්පත්","උත්සාහය හා සහෝදරයන්","නිවස හා මූලයන්","ඉගෙනීම හා නිර්මාණ","සේවය හා දිනචරියාව","හවුල් සබඳතා","වෙනස්වීම් හා පොදු සම්පත්","විශ්වාස හා සංචාර","රැකියාව හා වගකීම්","මිතුරන් හා අරමුණු","විවේකය හා හුදෙකලාව"],
};
const themes = {
  en: "initiative|patience|discernment|growth|curiosity|renewal after disruption|return and recovery|nurturing|close bonds|ancestry|enjoyment|agreements|craft|design|independence|purpose|friendship|responsibility|roots|conviction|endurance|listening|rhythm|healing traditions|intensity|depth|safe passage".split("|"),
  si: "ආරම්භය|ඉවසීම|විචාරය|වර්ධනය|කුතුහලය|වෙනසින් පසු පිබිදීම|නැවත ගොඩනැගීම|පෝෂණය|සමීප බැඳීම්|පරපුර|වින්දනය|එකඟතා|අත්කම්|නිර්මාණය|නිදහස|අරමුණ|මිත්‍රත්වය|වගකීම|මූලයන්|අධිෂ්ඨානය|නොපසුබට බව|සවන් දීම|රිද්මය|සුව කිරීමේ සම්ප්‍රදාය|තීව්‍රතාව|ගැඹුර|සුරක්ෂිත ගමන".split("|"),
};
const meanings: Record<string,[string,string]> = {
  sun:["identity","අනන්‍යතාව"],moon:["feelings","හැඟීම්"],mars:["action","ක්‍රියාව"],
  mercury:["communication","සන්නිවේදනය"],jupiter:["learning","ඉගෙනීම"],venus:["harmony","සමගිය"],
  saturn:["discipline","විනය"],rahu:["ambition","අභිලාෂය"],ketu:["detachment","අත්හැරීම"],
};
const signs=["mesha","vrishabha","mithuna","karka","simha","kanya","tula","vrischika","dhanu","makara","kumbha","meena"];
const exalted:Record<string,number>={sun:1,moon:2,mars:10,mercury:6,jupiter:4,venus:12,saturn:7};
const own:Record<string,number[]>={sun:[5],moon:[4],mars:[1,8],mercury:[3,6],jupiter:[9,12],venus:[2,7],saturn:[10,11]};

export function Reading({chart,identity,lang,advanced}: {chart:BirthChart;identity:BirthNakshatraResponse;lang:Locale;advanced:boolean}) {
  const d=getDictionary(lang);
  const en=lang==="en";
  const {index,pada}=identity.nakshatra;
  const quarter=(index-1)*4+pada-1;
  const sign=(key:string)=>translateEnum(d,"rashis",key);
  const planet=(key:string)=>translateEnum(d,"horaPlanets",key);
  return <section lang={lang} className="space-y-3 rounded-xl border border-accent/30 p-4 text-sm">
    <h3 className="text-lg font-bold">{en?"Reading the chart":"කේන්දරය කියවීම"}</h3>
    <p>{en?"Positions are calculated. The themes below are traditional associations, not predictions.":"පිහිටීම් ගණනය කර ඇත. පහත අදහස් සම්ප්‍රදායික සංකේත පමණි. ඒවා අනාවැකි නොවේ."}</p>
    <p><strong>{nakshatraName(index,lang)} · {d.sensitivity.pada} {pada}</strong> — {themes[lang][index-1]} · {en?"Navamsa":"නවාංශය"} {sign(signs[quarter%12])}</p>
    <p>{en?"A Pada is one quarter of a birth star. The Lagna sets the first house. A Mahadasha is the main planetary period, and an Antardasha is a shorter period within it.":"පාදය නැකතකින් හතරෙන් එකකි. ලග්නය පළමු භාවයයි. මහා දශාව ප්‍රධාන ග්‍රහ කාලයයි. අන්තර් දශාව එහි උප කාලයකි."}</p>
    {advanced && <p>Lahiri · {quarter+1}/108 · {Math.floor(quarter*10/3)}°{quarter%3*20}′ – {Math.floor((quarter+1)*10/3)}°{(quarter+1)%3*20}′ · {en?"Sign dignity only, not a full strength calculation. Planets together share a sign.":"රාශි බලය පමණි. සම්පූර්ණ බල ගණනයක් නොවේ. එකට පෙන්වන ග්‍රහයන් එකම රාශියේය."}</p>}
    <div className="grid gap-2 sm:grid-cols-2 print:grid-cols-2">
      {houses[lang].map((meaning,i)=>{
        const r=(chart.ascendant_rashi_index-1+i)%12+1;
        const occupants=chart.placements.filter(p=>p.rashi_index===r);
        return <div key={i} className="break-inside-avoid border-t border-current/15 py-2">
          <strong>{i+1} · {sign(signs[r-1])}</strong> — {meaning}
          {occupants.map(p=>{
            const dignity=exalted[p.key]===r?(en?"exalted":"උච්ච"):exalted[p.key] && Math.abs(exalted[p.key]-r)===6?(en?"debilitated":"නීච"):own[p.key]?.includes(r)?(en?"own sign":"ස්වක්ෂේත්‍ර"):"";
            return <p key={p.key}>{planet(p.key)} · {meanings[p.key]?.[en?0:1]} {advanced && `${p.degrees.toFixed(3)}° ${dignity}`}</p>
          })}
        </div>
      })}
    </div>
    <details className="print:hidden"><summary className="cursor-pointer font-semibold">{en?"Explore all 27 stars and 108 quarters":"නැකත් 27 සහ පාද 108"}</summary>
      {themes[lang].map((theme,n)=><div className="mt-2" key={n}><strong>{nakshatraName(n+1,lang)}</strong> · {theme}
        <p>{[0,1,2,3].map(p=>`${p+1} ${sign(signs[(n*4+p)%12])}`).join(" · ")}</p></div>)}
    </details>
  </section>;
}
