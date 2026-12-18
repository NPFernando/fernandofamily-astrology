import {
  fetchBirthChart,
  fetchBirthNakshatra,
  fetchDasha,
  fetchNavamsaChart,
  fetchSensitivity,
  fetchWindows,
  type BirthChartRequest,
  type BirdId,
} from "@/lib/api-client";
import type { Extra, ReportResult } from "./analysis";

// Keep each method's outputs together. A new method must supply its own
// identity, divisions, timing and provenance before being offered here.
export interface ChartMethod {
  name: string;
  calculate: (request: BirthChartRequest) => Promise<ReportResult>;
  supplements: (
    request: BirthChartRequest,
    bird: BirdId,
    day: string,
  ) => Promise<Extra>;
  candidates: (
    request: BirthChartRequest,
    anchor: number,
    minutes: number[],
  ) => Promise<ReportResult["chart"][]>;
}

export const lahiri: ChartMethod = {
  name: "Lahiri",
  async calculate(request) {
    const [identity, chart, dasha] = await Promise.all([
      fetchBirthNakshatra(request),
      fetchBirthChart(request),
      fetchDasha(request),
    ]);
    return { request, identity, chart, dasha };
  },
  async supplements(request, bird, day) {
    const { latitude, longitude, location_name, iana_tz } = request;
    // Three sunrise days include the pre-dawn hours of the requested date.
    const yesterday = new Date(Date.parse(day + "T00:00:00Z") - 86400000)
      .toISOString()
      .slice(0, 10);
    const [d9, sensitivity, today] = await Promise.all([
      fetchNavamsaChart(request).catch(() => undefined),
      fetchSensitivity(request).catch(() => undefined),
      fetchWindows({
        latitude,
        longitude,
        location_name,
        iana_tz,
        method: "bird",
        bird,
        days: 3,
        min_effect: "good",
        target_date: yesterday,
        target_time: "12:00:00",
      }).catch(() => undefined),
    ]);
    return { d9, sensitivity, today };
  },
  async candidates(request, anchor, minutes) {
    // Compare instants, including repeated hours, without changing birthplace.
    return Promise.all([
      fetchBirthChart(request),
      ...minutes.map((n) => {
        const iso = new Date(anchor + n * 60000).toISOString();
        return fetchBirthChart({
          ...request,
          birth_date: iso.slice(0, 10),
          birth_time: iso.slice(11, 19),
          iana_tz: "UTC",
        });
      }),
    ]);
  },
};
