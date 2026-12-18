import { expect, test } from "@playwright/test";
import { DICTS } from "./helpers";

for (const locale of ["en", "si"] as const) {
  test(`palm-leaf comparison and evidence in ${locale}`, async ({ page }) => {
    const copy = DICTS[locale].pages.methodology;
    await page.goto(`/${locale}/methodology`);
    await expect(page.getByRole("heading", { name: copy.manuscriptTitle })).toBeVisible();
    await expect(page.getByText(copy.timedCharts)).toBeVisible();
    await expect(page.getByText(copy.undatedTimes)).toBeVisible();
    const toggle = page.getByText(copy.clockTitle);
    await expect(page.getByText(copy.clockFinding)).toBeHidden();
    await toggle.click();
    await expect(page.getByText(copy.clockFinding)).toBeVisible();
    await expect(page.getByText(copy.starFinding)).toBeVisible();
    await toggle.press("Enter");
    await expect(page.getByText(copy.starFinding)).toBeHidden();
    await expect(page.getByRole("link", { name: copy.manuscriptLink })).toHaveAttribute(
      "href",
      /\/docs\/calculations\/sri-lankan-manuscripts\.md$/,
    );
  });
}
