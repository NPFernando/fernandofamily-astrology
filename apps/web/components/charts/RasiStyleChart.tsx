"use client";

import { useLocale } from "@/lib/locale-context";
import { translateEnum } from "@/lib/i18n";

// Same 12-rashi order used throughout the backend (panchanga.repository.
// RASHI_KEYS): index 0 = Aries (mesha).
const RASHI_KEYS_0BASED = [
  "mesha",
  "vrishabha",
  "mithuna",
  "karka",
  "simha",
  "kanya",
  "tula",
  "vrischika",
  "dhanu",
  "makara",
  "kumbha",
  "meena",
];

// North Indian layout: house-to-cell position is fixed (house 1/Lagna is
// always the top diamond) — unlike South Indian's fixed rashi-to-cell grid,
// here it's the *rashi occupying each house* that rotates with the
// Ascendant, matching Sri Lankan kendaraya convention. Geometry is on a
// 0-100 percentage coordinate system: 4 "kite" houses at the cardinal
// midpoints (1/4/7/10) and 8 triangular houses in the corners, following
// the classical diamond-plus-diagonals construction.
type HouseCell = { house: number; points: string; labelX: number; labelY: number };

const HOUSE_CELLS: HouseCell[] = [
  { house: 1, points: "50,0 75,25 50,50 25,25", labelX: 50, labelY: 25 },
  { house: 2, points: "0,0 50,0 25,25", labelX: 25, labelY: 8.33 },
  { house: 3, points: "0,0 25,25 0,50", labelX: 8.33, labelY: 25 },
  { house: 4, points: "0,50 25,25 50,50 25,75", labelX: 25, labelY: 50 },
  { house: 5, points: "0,50 25,75 0,100", labelX: 8.33, labelY: 75 },
  { house: 6, points: "0,100 25,75 50,100", labelX: 25, labelY: 91.67 },
  { house: 7, points: "50,100 25,75 50,50 75,75", labelX: 50, labelY: 75 },
  { house: 8, points: "50,100 75,75 100,100", labelX: 75, labelY: 91.67 },
  { house: 9, points: "100,100 75,75 100,50", labelX: 91.67, labelY: 75 },
  { house: 10, points: "100,50 75,75 50,50 75,25", labelX: 75, labelY: 50 },
  { house: 11, points: "100,50 75,25 100,0", labelX: 91.67, labelY: 25 },
  { house: 12, points: "100,0 75,25 50,0", labelX: 75, labelY: 8.33 },
];

// House 1 always carries the Ascendant's rashi; house N carries the rashi
// (N-1) positions ahead of it in the 12-rashi cycle.
function rashiIndex0BasedForHouse(ascendantRashiIndex1Based: number, house: number): number {
  return (ascendantRashiIndex1Based - 1 + (house - 1)) % 12;
}

// Same degree/minute rounding-carry convention as
// components/panchanga/SkyTodayPanel.tsx's inSignDegree() — the input here
// is already the in-sign (0-30) value, not a raw longitude needing % 30.
function formatDegreeMinutes(deg: number): string {
  let degrees = Math.floor(deg);
  let minutes = Math.round((deg - degrees) * 60);
  if (minutes === 60) {
    degrees += 1;
    minutes = 0;
  }
  return `${degrees}°${String(minutes).padStart(2, "0")}′`;
}

export type RasiStyleChartData = {
  ascendant_rashi_index: number;
  ascendant_rashi_key: string;
  ascendant_degrees?: number;
  placements: { key: string; rashi_key: string; degrees?: number }[];
};

// An extra category of points rendered as visually-distinct chips in the
// same house cells (e.g. the birth chart's yogatara star overlay). Labels
// arrive pre-resolved: overlay points aren't grahas, so they don't go
// through the horaPlanets enum group the way placements do.
export type RasiChartOverlayPoint = { key: string; rashi_key: string; degrees?: number; label: string };

export function RasiStyleChart({
  chart,
  ascendantLabel,
  testIdPrefix,
  showHouseNumbers = false,
  showDegrees = false,
  overlays,
  changed,
}: {
  chart: RasiStyleChartData;
  ascendantLabel: string;
  testIdPrefix: string;
  showHouseNumbers?: boolean;
  showDegrees?: boolean;
  overlays?: RasiChartOverlayPoint[];
  changed?: string[];
}) {
  const { dict } = useLocale();

  // Computed once per house and reused for both the visual cell and the
  // sr-only table row below, so the two representations cannot drift apart.
  const houseRows = HOUSE_CELLS.map(({ house, labelX, labelY }) => {
    const rashiKey = RASHI_KEYS_0BASED[rashiIndex0BasedForHouse(chart.ascendant_rashi_index, house)];
    const grahasHere = chart.placements.filter((p) => p.rashi_key === rashiKey);
    const overlaysHere = overlays?.filter((o) => o.rashi_key === rashiKey) ?? [];
    const isAscendant = chart.ascendant_rashi_key === rashiKey;
    return { house, labelX, labelY, rashiKey, grahasHere, overlaysHere, isAscendant };
  });

  return (
    <div
      role="img"
      aria-label={`${ascendantLabel}: ${translateEnum(dict, "rashis", chart.ascendant_rashi_key)}`}
      className="relative aspect-square max-w-md rounded-xl border border-black/10 bg-white/30 dark:border-white/10 dark:bg-white/[.03]"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <g className="stroke-black/10 dark:stroke-white/10" fill="none" strokeWidth="0.5">
          <rect x="0" y="0" width="100" height="100" />
          <path d="M0,0 L100,100 M100,0 L0,100" />
          <path d="M50,0 L100,50 L50,100 L0,50 Z" />
        </g>
      </svg>
      <div className="sr-only"><table>
        <caption>{ascendantLabel}</caption>
        <thead>
          <tr>
            <th scope="col">{dict.ui.house}</th>
            <th scope="col">{dict.ui.rashi}</th>
            <th scope="col">{dict.ui.occupants}</th>
          </tr>
        </thead>
        <tbody>
          {houseRows.map(({ house, rashiKey, grahasHere, overlaysHere, isAscendant }) => {
            const occupants = [
              isAscendant ? ascendantLabel : null,
              ...grahasHere.map((p) => translateEnum(dict, "horaPlanets", p.key)),
              ...overlaysHere.map((o) => o.label),
            ].filter((v): v is string => v !== null);
            return (
              <tr key={house}>
                <th scope="row">{house}</th>
                <td>{translateEnum(dict, "rashis", rashiKey)}</td>
                <td>{occupants.length > 0 ? occupants.join(", ") : dict.ui.none}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      {houseRows.map(({ house, labelX, labelY, rashiKey, grahasHere, overlaysHere, isAscendant }) => (
        <div
          key={house}
          aria-hidden="true"
          data-testid={`${testIdPrefix}-cell-${rashiKey}`}
          className="absolute flex max-w-[30%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center text-[10px] leading-tight sm:text-xs"
          style={{ left: `${labelX}%`, top: `${labelY}%`, background: changed?.includes(rashiKey) ? "rgba(234, 163, 30, .24)" : undefined }}
        >
          {showHouseNumbers && <span className="text-[9px] font-semibold opacity-70">{house}</span>}
          <span className="font-medium opacity-70">{translateEnum(dict, "rashis", rashiKey)}</span>
          <div className="flex flex-wrap justify-center gap-0.5">
            {isAscendant && (
              <span className="rounded bg-accent/20 px-1 font-semibold text-accent">
                {ascendantLabel}
                {showDegrees && chart.ascendant_degrees !== undefined && (
                  <> {formatDegreeMinutes(chart.ascendant_degrees)}</>
                )}
              </span>
            )}
            {grahasHere.map((p) => (
              <span key={p.key} className="rounded bg-black/5 px-1 dark:bg-white/10">
                {translateEnum(dict, "horaPlanets", p.key)}
                {showDegrees && p.degrees !== undefined && <> {formatDegreeMinutes(p.degrees)}</>}
              </span>
            ))}
            {overlaysHere.map((o) => (
              <span
                key={o.key}
                data-testid={`${testIdPrefix}-overlay-${o.key}`}
                className="rounded border border-accent/30 bg-transparent px-1 text-[9px] italic opacity-70 sm:text-[11px]"
              >
                {o.label}
                {showDegrees && o.degrees !== undefined && <> {formatDegreeMinutes(o.degrees)}</>}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
