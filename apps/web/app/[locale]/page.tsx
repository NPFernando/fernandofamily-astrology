import { Today } from "@/components/layout/Today";
import { ToolDirectory } from "@/components/layout/ToolDirectory";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getDictionary, resolveKey } from "@/lib/i18n";
import { localizedPageMetadata, resolveLocale } from "@/lib/page-metadata";
import { enabledFeatures } from "@/lib/feature-registry";
import { PUBLIC_BASE_URL, PUBLIC_REPOSITORY_URL } from "@/lib/site-config";
import { BIRD_ICONS } from "@/components/icons/birds";
import { FeatureIcon } from "@/components/icons/features";
import { FEATURE_POSTERS, LANDING_POSTER, isFeatureVisualId } from "@/lib/feature-assets";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  return localizedPageMetadata(params, "landing", "");
}

const BIRD_ORDER = ["vulture", "owl", "crow", "cock", "peacock"] as const;

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const features = enabledFeatures();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: dict.platform.name,
        url: PUBLIC_BASE_URL,
        inLanguage: ["en", "si"],
      },
      ...features.map((feature) => ({
        "@type": "WebApplication",
        name: resolveKey(dict, feature.titleKey),
        url: `${PUBLIC_BASE_URL}/${locale}${feature.route}`,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description: resolveKey(dict, feature.descriptionKey),
        license: `${PUBLIC_REPOSITORY_URL}/blob/main/LICENSE`,
      })),
    ],
  };

  return (
    <div className="flex flex-col gap-7">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="relative min-h-[16rem] overflow-hidden rounded-2xl px-6 py-10 text-center sm:min-h-[19rem] sm:px-10 lg:text-left">
        <Image
          src={LANDING_POSTER}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/78 via-black/42 to-black/10" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background/80 to-transparent" />
        <div className="relative max-w-2xl">
          <h1 className="text-3xl font-bold text-white drop-shadow-sm sm:text-5xl">
            {dict.platform.name}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-xl">{dict.platform.tagline}</p>
        </div>
        <div
          aria-hidden
          className="relative mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-4 lg:justify-start"
        >
          {BIRD_ORDER.map((bird) => {
            const Icon = BIRD_ICONS[bird];
            return (
              <span
                key={bird}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 backdrop-blur-sm sm:h-14 sm:w-14"
              >
                <Icon className="text-2xl sm:text-3xl" />
              </span>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link className="rounded-xl bg-accent p-3 text-center font-semibold text-white" href={`/${locale}/birth-chart`}>{dict.sensitivity.title}</Link>
        <Link className="rounded-xl border border-accent p-3 text-center font-semibold text-accent" href={`/${locale}/horoscope-report`}>{locale==="en"?"My horoscope":"මගේ කේන්දරය"}</Link>
      </div>
      <Today />

      <section aria-labelledby="journeys-title" className="rounded-2xl border border-accent/25 bg-accent/[.06] p-5 sm:p-6">
        <h2 id="journeys-title" className="text-xl font-bold sm:text-2xl">{dict.landing.journeysTitle}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed opacity-80">{dict.landing.journeysBody}</p>
        <div className="mt-5 grid gap-3 md:grid-cols-3" data-testid="quick-start-journeys">
          {[
            { key: "today", href: "/daily-guide", icon: "daily-guide" as const, title: dict.landing.todayTitle, body: dict.landing.todayBody },
            { key: "person", href: "/birth-nakshatra", icon: "birth-nakshatra" as const, title: dict.landing.personTitle, body: dict.landing.personBody },
            { key: "family", href: "/family-almanac", icon: "family-almanac" as const, title: dict.landing.familyTitle, body: dict.landing.familyBody },
          ].map((journey) => (
            <Link prefetch={false}
              key={journey.key}
              href={`/${locale}${journey.href}`}
              className="rounded-xl border border-black/10 bg-background/65 p-4 transition hover:border-accent/60 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-white/10"
            >
              <FeatureIcon feature={journey.icon} className="text-2xl text-accent" />
              <h3 className="mt-3 font-semibold">{journey.title}</h3>
              <p className="mt-1 text-sm leading-relaxed opacity-75">{journey.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <ToolDirectory>
        {features.map((f) => {
          const visual = isFeatureVisualId(f.icon) ? f.icon : null;
          return (
            <Link prefetch={false}
              key={f.id}
              href={`/${locale}${f.route}`}
              className="group flex h-full flex-col overflow-hidden rounded-lg border border-black/10 bg-white/30 shadow-sm transition hover:border-accent/50 hover:shadow-md motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 dark:border-white/10 dark:bg-white/[.03] dark:focus-visible:ring-offset-background"
            >
              {visual && (
                <div className="relative hidden aspect-[16/7] overflow-hidden bg-gradient-to-br from-slate-950 to-amber-950 shadow-inner sm:block">
                  <Image
                    src={FEATURE_POSTERS[visual]}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 50vw, 100vw"
                    className="object-cover transition duration-300 group-hover:scale-[1.025] group-focus-visible:scale-[1.025]"
                  />
                  <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/5 ring-1 ring-inset ring-black/15 dark:ring-white/10" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-3 pr-12 sm:p-5">
                <h2 className="flex items-center gap-3 text-lg font-semibold leading-snug text-accent sm:text-xl">
                  {visual && <FeatureIcon feature={visual} className="shrink-0 text-2xl" />}
                  {resolveKey(dict, f.titleKey)}
                </h2>
                <p className="mt-3 hidden text-sm leading-relaxed opacity-80 sm:block">{resolveKey(dict, f.descriptionKey)}</p>
              </div>
            </Link>
          );
        })}
      </ToolDirectory>

      <section className="rounded-lg border border-black/10 bg-white/25 p-4 text-sm opacity-80 dark:border-white/10 dark:bg-white/[.03]">
        <p>{dict.disclaimer.text}</p>
        <Link prefetch={false} href={`/${locale}/disclaimer`} className="mt-1 inline-block underline">
          {dict.nav.disclaimer}
        </Link>
      </section>

      <section className="flex flex-wrap gap-4 text-sm">
        <Link prefetch={false} href={`/${locale}/methodology`} className="underline">
          {dict.nav.methodology}
        </Link>
        <Link prefetch={false} href={`/${locale}/licensing`} className="underline">
          {dict.nav.licensing}
        </Link>
      </section>
    </div>
  );
}
