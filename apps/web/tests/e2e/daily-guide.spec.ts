import { test, expect } from "@playwright/test";
import { DICTS, watchForBirthDataInUrls, type LocaleKey } from "./helpers";

async function waitForDailyGuide(page: import("@playwright/test").Page, locale: LocaleKey) {
  const deadline = Date.now() + 75_000;
  while (Date.now() < deadline) {
    if (await page.locator('[data-testid="daily-guide-result"]').isVisible().catch(() => false)) return;

    const retry = page.getByRole("button", { name: DICTS[locale].ui.retry, exact: true }).first();
    if (await retry.isVisible().catch(() => false)) await retry.click();
    await page.waitForTimeout(500);
  }
  await expect(page.locator('[data-testid="daily-guide-result"]')).toBeVisible();
}

async function openDailyGuide(page: import("@playwright/test").Page, locale: LocaleKey) {
  await page.goto(`/${locale}/daily-guide`);
  await waitForDailyGuide(page, locale);
}

async function gotoDate(page: import("@playwright/test").Page, date: string) {
  await page.locator('input[type="date"]').fill(date);
  await page.waitForTimeout(300);
}

async function seedFamilyWeekProfiles(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "ff_saved_profiles",
      JSON.stringify([
        {
          id: "week-amma",
          label: "Amma",
          bird: "peacock",
          nakshatra_index: null,
          paksha: null,
          moon_rashi_index: null,
          created_at: "2026-07-17T00:00:00.000Z",
        },
        {
          id: "week-thaththa",
          label: "Thaththa",
          bird: "owl",
          nakshatra_index: null,
          paksha: null,
          moon_rashi_index: null,
          created_at: "2026-07-17T00:01:00.000Z",
        },
      ]),
    );
  });
}

for (const locale of ["en", "si"] as const) {
  test(`daily guide (${locale}): zero-click render combines Panchanga and Pancha Pakshi`, async ({ page }) => {
    const watcher = watchForBirthDataInUrls(page);
    await openDailyGuide(page, locale);
    const dict = DICTS[locale];

    await expect(page.locator('[data-testid="daily-guide-summary"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-command-center"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-command-center"]')).toContainText(DICTS[locale].dailyGuide.todayCommandCenterTitle);
    await expect(page.locator('[data-testid="daily-guide-timing-timeline"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-timing-timeline-strip"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-family-board"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-current"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-good-windows"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-personal-strength"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-disha-shool"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-avoid-times"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-panchanga"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-sun-moon"]')).toBeVisible();
    await expect(page.locator('[data-testid="daily-guide-avoid-times"]').getByText(dict.panchanga.rahuKala)).toBeVisible();
    await expect(page.getByTestId("daily-guide-panchanga").getByText(dict.panchanga.nakshatra, { exact: true })).toBeVisible();
    await expect(page.getByText(dict.dailyGuide.timeline.title)).toBeVisible();
    watcher.assertClean();
  });
}

test("daily guide: result navigation and source context are available", async ({ page }) => {
  await openDailyGuide(page, "en");
  const navigation = page.locator('[data-testid="result-navigation"]');
  await expect(navigation).toContainText(DICTS.en.dailyGuide.currentTitle);
  const source = page.locator('[data-testid="source-context"]');
  await expect(source).toContainText(DICTS.en.ui.sourceContextTitle);
  await source.getByText(DICTS.en.ui.sourceContextTitle).click();
  await expect(source).toContainText(DICTS.en.ui.sourceContextBody);
});

test("daily guide: real Poya date shows Poya badge and ordinary date shows next Poya", async ({
  page,
}) => {
  await openDailyGuide(page, "en");
  await gotoDate(page, "2026-07-29");
  const badge = page.locator('[data-testid="daily-guide-poya-badge"]');
  await expect(badge).toBeVisible({ timeout: 20_000 });
  await expect(badge).toContainText(DICTS.en.panchanga.poyaTodayLabel);
  const poyaDetail = page.locator('[data-testid="daily-guide-poya-detail"]');
  await expect(poyaDetail).toBeVisible();
  await expect(poyaDetail).toContainText(DICTS.en.enums.sinhalaMonths.esala);
  await expect(poyaDetail).toContainText(DICTS.en.panchanga.moonrise);

  await gotoDate(page, "2026-07-15");
  await expect(page.locator('[data-testid="daily-guide-poya-badge"]')).toHaveCount(0);
  await expect(page.locator('[data-testid="daily-guide-poya-detail"]')).toContainText(
    DICTS.en.dailyGuide.nextPoyaDetailTitle,
  );
  await expect(page.locator('[data-testid="daily-guide-poya-detail"]')).toContainText(DICTS.en.enums.sinhalaMonths.esala);
});

test("daily guide: date query opens the requested Poya date", async ({ page }) => {
  await page.goto("/si/daily-guide?date=2026-07-29");
  await waitForDailyGuide(page, "si");
  const poyaDetail = page.locator('[data-testid="daily-guide-poya-detail"]');
  await expect(poyaDetail).toContainText(DICTS.si.panchanga.poyaTodayLabel);
  await expect(poyaDetail).toContainText(DICTS.si.enums.sinhalaMonths.esala);
});

test("daily guide: known Nakshatra unlocks Tara Bala without birth data in URLs", async ({ page }) => {
  const watcher = watchForBirthDataInUrls(page);
  await openDailyGuide(page, "en");
  const picker = page.locator('[data-testid="daily-guide-known-nakshatra"]');
  await picker.locator("select").first().selectOption("1");
  await picker.locator("select").nth(1).selectOption("waxing");
  await picker.getByRole("button", { name: DICTS.en.dailyGuide.useKnownNakshatra }).click();

  await expect(page.locator('[data-testid="daily-guide-tara-bala"]')).not.toContainText(
    DICTS.en.dailyGuide.taraBalaPrompt,
    { timeout: 20_000 },
  );
  await expect(page.locator('[data-testid="daily-guide-tara-bala"]')).toContainText(
    DICTS.en.ui.taraBala,
  );
  watcher.assertClean();
});

test("daily guide: family day board compares saved profiles without birth data in URLs", async ({ page }) => {
  const watcher = watchForBirthDataInUrls(page);
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "ff_saved_profiles",
      JSON.stringify([
        {
          id: "family-enriched",
          label: "Amma",
          bird: null,
          nakshatra_index: 5,
          paksha: "waxing",
          moon_rashi_index: 7,
          created_at: "2026-07-17T00:00:00.000Z",
        },
        {
          id: "family-direct",
          label: "Appachchi",
          bird: "owl",
          nakshatra_index: null,
          paksha: null,
          moon_rashi_index: null,
          created_at: "2026-07-17T00:01:00.000Z",
        },
      ]),
    );
  });

  await openDailyGuide(page, "en");
  const board = page.locator('[data-testid="daily-guide-family-board"]');
  await expect(board).toContainText(DICTS.en.dailyGuide.familyBoardTitle);

  const enriched = board.locator('[data-testid="daily-guide-family-profile"]').filter({ hasText: "Amma" });
  await expect(enriched).toBeVisible({ timeout: 20_000 });
  await expect(enriched).not.toContainText(DICTS.en.dailyGuide.familyBoardNeedsNakshatra);
  await expect(enriched).not.toContainText(DICTS.en.dailyGuide.familyBoardNeedsMoonRashi);
  await expect(enriched).toContainText(DICTS.en.dailyGuide.familyBoardBestWindow);

  const direct = board.locator('[data-testid="daily-guide-family-profile"]').filter({ hasText: "Appachchi" });
  await expect(direct).toContainText(DICTS.en.dailyGuide.familyBoardNeedsNakshatra);
  await expect(direct).toContainText(DICTS.en.dailyGuide.familyBoardNeedsMoonRashi);
  await direct.getByRole("button", { name: DICTS.en.dailyGuide.familyBoardUseProfile }).click();
  await expect(page.locator('[data-testid="daily-guide-summary"]')).toContainText(
    DICTS.en.enums.birds.owl,
    { timeout: 20_000 },
  );

  watcher.assertClean();
});

test("daily guide: family week planner shows Poya context and opens selected day", async ({ page }) => {
  await seedFamilyWeekProfiles(page);
  const watcher = watchForBirthDataInUrls(page);
  await openDailyGuide(page, "en");
  await gotoDate(page, "2026-07-23");
  await page.getByRole("tab", { name: DICTS.en.dailyGuide.viewWeek }).click();

  const planner = page.locator('[data-testid="daily-guide-family-week-planner"]');
  await expect(planner).toBeVisible();
  await expect(planner).toContainText(DICTS.en.dailyGuide.familyWeekTitle);
  await expect(planner.getByTestId("daily-guide-family-week-profiles")).toContainText("Amma");
  await expect(planner.getByTestId("daily-guide-family-week-profiles")).toContainText("Thaththa");
  await expect(planner.locator('[data-testid="daily-guide-family-week-day"]')).toHaveCount(7);
  await expect(planner.locator('[data-testid="daily-guide-family-week-poya"]')).toContainText(
    DICTS.en.enums.sinhalaMonths.esala,
    { timeout: 60_000 },
  );
  await expect(
    planner
      .locator('[data-testid="daily-guide-family-week-shared-window"], [data-testid="daily-guide-family-week-individual-window"]')
      .first(),
  ).toBeVisible({ timeout: 60_000 });

  const poyaCard = planner.locator('[data-testid="daily-guide-family-week-poya"]').locator("xpath=ancestor::article[1]");
  await poyaCard.getByTestId("daily-guide-family-week-use-date").click();
  await expect(page.locator('[data-testid="daily-guide-result"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-testid="daily-guide-summary"]')).toContainText("July 29");
  watcher.assertClean();
});

test("daily guide: changing bird refreshes the guide identity", async ({ page }) => {
  await openDailyGuide(page, "en");
  await page.getByRole("button", { name: DICTS.en.enums.birds.owl, exact: true }).click();
  await expect(page.locator('[data-testid="daily-guide-summary"]')).toContainText(
    DICTS.en.enums.birds.owl,
    { timeout: 20_000 },
  );
});

test("daily guide: the tab's active derived profile is used ahead of the newest profile", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("ff_saved_profiles", JSON.stringify([
      { id: "active-owl", label: "Active Owl", bird: "owl", nakshatra_index: null, paksha: null, moon_rashi_index: null, created_at: "2026-08-05T00:00:00.000Z" },
      { id: "newer-peacock", label: "Newer Peacock", bird: "peacock", nakshatra_index: null, paksha: null, moon_rashi_index: null, created_at: "2026-08-05T00:01:00.000Z" },
    ]));
    window.sessionStorage.setItem("ff_active_profile_id", "active-owl");
  });
  await openDailyGuide(page, "en");
  await expect(page.locator('[data-testid="daily-guide-summary"]')).toContainText(DICTS.en.enums.birds.owl);
});

test("@mobile daily guide keeps cards within 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openDailyGuide(page, "si");
  await expect(page.locator('[data-testid="daily-guide-timing-timeline-cards"]')).toBeVisible();
  await page.getByRole("tab", { name: DICTS.si.dailyGuide.viewWeek }).click();
  await expect(page.locator('[data-testid="daily-guide-family-week-planner"]')).toBeVisible();
  const hasHScroll = await page.evaluate(() => document.body.scrollWidth > window.innerWidth + 5);
  expect(hasHScroll).toBe(false);
});

test("daily guide: landing card, nav link, and sitemap are present", async ({ page, request }) => {
  await page.goto("/en");
  await expect(
    page.getByRole("link", { name: new RegExp(DICTS.en.features.dailyGuide.title) }).first(),
  ).toBeVisible();
  await page.locator('details[data-group="today"] summary').click();
  await page.getByRole("link", { name: DICTS.en.nav.dailyGuide }).first().click();
  await expect(page).toHaveURL(/\/en\/daily-guide$/);
  await waitForDailyGuide(page, "en");

  const res = await request.get("/sitemap.xml");
  const body = await res.text();
  expect(body).toContain("/en/daily-guide");
  expect(body).toContain("/si/daily-guide");
});
