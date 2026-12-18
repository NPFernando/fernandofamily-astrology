"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/locale-context";
import { enabledFeatures } from "@/lib/feature-registry";
import { resolveKey } from "@/lib/i18n";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { InstallAppButton } from "@/components/layout/InstallAppButton";
import { LocalVaultControl } from "@/components/layout/LocalVaultControl";
import { PrivatePersonSwitcher } from "@/components/layout/PrivatePersonSwitcher";

export function Nav() {
  const { locale, dict } = useLocale();
  const pathname = usePathname();
  const features = enabledFeatures();
  const featureLabel = (id: string, fallback: string) => {
    if (id === "birth-nakshatra") return dict.nav.birthNakshatra;
    if (id === "pancha-pakshi") return dict.nav.panchaPakshi;
    if (id === "panchanga") return dict.nav.panchanga;
    if (id === "moon-calendar") return dict.nav.moonCalendar;
    if (id === "daily-guide") return dict.nav.dailyGuide;
    if (id === "family-almanac") return dict.nav.familyAlmanac;
    if (id === "muhurta") return dict.nav.muhurta;
    if (id === "divisional-charts") return dict.nav.divisionalCharts;
    if (id === "porondam") return dict.nav.porondam;
    if (id === "birth-chart") return dict.nav.birthChart;
    if (id === "horoscope-report") return dict.nav.horoscopeReport;
    if (id === "dasha") return dict.nav.dasha;
    return fallback;
  };
  const links = [
    ...features.map((f) => ({
      href: `/${locale}${f.route}`,
      label: featureLabel(f.id, resolveKey(dict, f.titleKey)),
    })),
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/methodology`, label: dict.nav.methodology },
  ];

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const groups = {
    today: ["daily-guide", "pancha-pakshi", "panchanga"],
    charts: ["birth-nakshatra", "birth-chart", "divisional-charts", "dasha", "horoscope-report"],
    planning: ["moon-calendar", "muhurta", "family-almanac"],
    matching: ["compatibility", "porondam"],
    learn: ["about", "methodology"],
  };

  return (
    <header data-app-shell className="border-b border-black/10 dark:border-white/10">
      <nav className="mx-auto grid max-w-6xl gap-3 px-4 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <Link
          href={`/${locale}`}
          aria-current={pathname === `/${locale}` ? "page" : undefined}
          className="text-lg font-semibold leading-snug text-amber-800 dark:text-amber-400"
        >
          {dict.platform.name}
        </Link>
        <div
          className="relative z-30 order-last flex flex-wrap gap-1 border-t border-black/10 pt-2 sm:col-span-2 dark:border-white/10"
          aria-label={dict.ui.pageNavigation}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              event.currentTarget.querySelector("details[open]")?.removeAttribute("open");
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              const menu = event.currentTarget.querySelector("details[open]");
              menu?.removeAttribute("open");
              menu?.querySelector("summary")?.focus();
            }
          }}
        >
          {(Object.keys(groups) as (keyof typeof groups)[]).map((group) => {
            const items = links.filter(link => groups[group].includes(link.href.slice(4)));
            if (!items.length) return null;
            const active = items.find(link => isActive(link.href));
            return (
              <details key={group} name="tools" data-group={group} className="lg:relative">
                <summary className={`cursor-pointer rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent/10 ${active ? "bg-accent/10 text-accent" : ""}`}>
                  {dict.overview[group]}
                </summary>
                <div className="absolute inset-x-0 top-full mt-1 grid rounded-xl border border-black/10 bg-background p-2 shadow-xl lg:right-auto lg:w-56 dark:border-white/20">
                  {items.map(link => (
                    <Link key={link.href} href={link.href}
                      onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")}
                      aria-current={isActive(link.href) ? "page" : undefined}
                      className="rounded-lg px-3 py-3 text-sm hover:bg-accent/10 aria-[current]:text-accent">
                      {link.label}
                    </Link>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <LanguageSwitch />
          <ThemeToggle />
          <InstallAppButton />
          <LocalVaultControl />
          <PrivatePersonSwitcher />
          <AccountMenu />
        </div>
      </nav>
    </header>
  );
}
