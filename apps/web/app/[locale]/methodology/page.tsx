import { ArchiveMethods } from "@/components/birth-chart/ArchiveMethods";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n";
import { localizedPageMetadata, resolveLocale } from "@/lib/page-metadata";
import { DEPLOYED_COMMIT, PUBLIC_REPOSITORY_URL } from "@/lib/site-config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  return localizedPageMetadata(params, "methodology", "/methodology");
}

export default async function MethodologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const dict = getDictionary(await resolveLocale(params));
  const m = dict.pages.methodology;
  const revision = /^[a-f0-9]{40}$/.test(DEPLOYED_COMMIT) ? DEPLOYED_COMMIT : "main";
  return (
    <article className="max-w-2xl">
      <h1 className="text-2xl font-bold">{m.title}</h1>
      <p className="mt-4 leading-relaxed">{m.sunriseDay}</p>
      <p className="mt-4 leading-relaxed">{m.birdMapping}</p>
      <p className="mt-4 leading-relaxed">{m.periods}</p>
      <p className="mt-4 leading-relaxed">{m.timezones}</p>
      <p className="mt-4 leading-relaxed">{m.limitations}</p>
      <h2 className="mt-8 text-xl font-bold">{m.panchangaHeading}</h2>
      <p className="mt-4 leading-relaxed">{m.panchangaAyanamsa}</p>
      <p className="mt-4 leading-relaxed">{m.panchangaPoyaRule}</p>
      <p className="mt-4 leading-relaxed">{m.panchangaDivergence}</p>
      <p className="mt-4 leading-relaxed">{m.historicalDates}</p>
      <section className="mt-8 rounded-2xl border border-accent/30 bg-accent/5 p-5">
        <h2 className="text-xl font-bold">{m.comparisonTitle}</h2>
        <p className="mt-3 leading-relaxed">{m.comparison}</p>
        <p className="mt-3 leading-relaxed">{m.comparisonOffset}</p>
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-bold">{m.manuscriptTitle}</h2>
        <p className="mt-3 leading-relaxed">{m.timedCharts}</p>
        <p className="mt-3 leading-relaxed">{m.undatedTimes}</p>
        <details className="mt-4 rounded-xl border border-accent/30 p-4">
          <summary className="cursor-pointer font-semibold">{m.clockTitle}</summary>
          <p className="mt-3 leading-relaxed">{m.clockFinding}</p>
          <p className="mt-3 leading-relaxed">{m.starFinding}</p>
        </details>
        <a
          href={`${PUBLIC_REPOSITORY_URL}/blob/${revision}/docs/calculations/sri-lankan-manuscripts.md`}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-4 inline-block underline"
        >
          {m.manuscriptLink}
        </a>
      </section>
      <ArchiveMethods />
      <a
        href={`${PUBLIC_REPOSITORY_URL}/tree/${revision}/docs/calculations`}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-4 inline-block underline"
      >
        {m.sourceLinkLabel}
      </a>
    </article>
  );
}
