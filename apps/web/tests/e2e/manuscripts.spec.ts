import { expect, test } from "@playwright/test";
import { DICTS } from "./helpers";

for (const locale of ["en", "si"] as const) {
  test(`palm-leaf comparison and evidence in ${locale}`, async ({ page }) => {
    const copy = DICTS[locale].pages.methodology;
    await page.goto(`/${locale}/methodology`);
    await expect(page.getByRole("heading", { name: copy.manuscriptTitle })).toBeVisible();
    await expect(page.getByText(copy.timedCharts)).toBeVisible();
    await expect(page.getByText(copy.undatedTimes)).toBeVisible();
    await expect(page.getByRole("link", { name: copy.manuscriptLink })).toHaveAttribute(
      "href",
      /\/docs\/calculations\/sri-lankan-manuscripts\.md$/,
    );
  });
}
