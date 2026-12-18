import { useLocale } from "@/lib/locale-context";
import { nakshatraName, translateEnum } from "@/lib/i18n";
import type { BirthChart } from "@/lib/api-client";
import { quarter } from "@/lib/horoscope/analysis";

function angle(value: number) {
  return value.toFixed(3) + "°";
}

export function Comparison({ charts }: { charts: BirthChart[] }) {
  const { dict, locale } = useLocale();
  const c = dict.birthTimeline;
  const sign = (key: string) => translateEnum(dict, "rashis", key);
  const rows: { title: string; cells: string[]; degrees?: string[] }[] = [];
  const add = (
    title: string,
    cell: (chart: BirthChart) => string,
    degree?: (chart: BirthChart) => number,
  ) => {
    rows.push({
      title,
      cells: charts.map(cell),
      degrees: degree && charts.map((chart) => angle(degree(chart))),
    });
  };
  add(
    dict.sensitivity.lagna,
    (chart) => sign(chart.ascendant_rashi_key),
    (chart) => chart.ascendant_degrees,
  );
  add(dict.sensitivity.nakshatra, (chart) =>
    nakshatraName(Math.floor(quarter(chart) / 4) + 1, locale),
  );
  add(dict.sensitivity.pada, (chart) => String((quarter(chart) % 4) + 1));
  for (const { key } of charts[0].placements) {
    const planet = (chart: BirthChart) =>
      chart.placements.find((p) => p.key === key)!;
    add(
      translateEnum(dict, "horaPlanets", key),
      (chart) => {
        const p = planet(chart);
        const house =
          ((p.rashi_index - chart.ascendant_rashi_index + 12) % 12) + 1;
        return `${sign(p.rashi_key)} · ${c.house} ${house}`;
      },
      (chart) => planet(chart).degrees,
    );
  }
  return (
    <>
      <p className="my-2 text-sm print:text-xs">
        {rows.some((r) => new Set(r.cells).size > 1) ? c.changes : c.same}
      </p>
      <table className="w-full table-fixed text-left text-xs sm:text-sm print:text-xs [overflow-wrap:anywhere]">
        <caption className="sr-only">{c.heading}</caption>
        <thead>
          <tr className="border-b border-current/25">
            <th className="w-1/4 py-2" scope="col">
              {c.position}
            </th>
            {[c.base, c.selected, c.selected + " B"]
              .slice(0, charts.length)
              .map((name) => (
                <th key={name} scope="col" className="p-1">
                  {name}
                </th>
              ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ title, cells, degrees }) => (
            <tr
              key={title}
              className={
                new Set(cells).size > 1
                  ? "bg-accent/15 font-semibold print:bg-gray-200"
                  : "border-b border-current/10"
              }
            >
              <th scope="row" className="py-2 pr-1 print:py-1">
                {title}
              </th>
              {cells.map((value, i) => (
                <td key={i} className="p-1">
                  {value}
                  {degrees && (
                    <span className="block text-xs font-normal tabular-nums print:inline">
                      {" "}
                      {degrees[i]}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
