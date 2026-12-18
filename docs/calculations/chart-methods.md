# Adding a chart method

Implement ChartMethod in apps/web/lib/horoscope/engine.ts. Keep the core birth identity, D1 and Dasha calculation together. Return unavailable supplementary results explicitly so a failed D9 or daily lookup cannot silently substitute another method.

Preserve the historical offset when comparing instants. Use the birthplace civil date for day-based periods. Test midnight, sunrise, exact boundaries, missing results and mixed engine versions. Update the cross-checks in analysis.ts for each method and validate against independently dated examples before enabling it in reports.

Internal agreement cannot establish the recorded birth time. Archive scenarios stay separate from personal results. Keep practical planning advice independent of predictions.
