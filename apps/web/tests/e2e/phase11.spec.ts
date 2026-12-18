import { expect, test } from "@playwright/test";

test("@mobile search and pin a tool", async ({ page }) => {
  await page.goto("/en");
  const directory = page.locator("#tools");
  await directory.getByRole("searchbox").fill("timeline");
  const pin = directory.getByRole("button", { name: /Favourite Birth Chart/ });
  await pin.click();
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(directory.getByText("Favourites")).toBeVisible();
});

test("carry a temporary identity to the dashboard and print both languages", async ({
  page,
}) => {
  await page.goto("/en/birth-nakshatra");
  await expect(page.getByText(/Asia\/Colombo/).first()).toBeVisible();
  await page.locator("input[type=date]").fill("1952-01-28");
  await page.locator("input[type=time]").fill("17:45");
  await page.getByRole("button", { name: "Calculate birth identity" }).click();
  await page
    .getByTestId("birth-nakshatra-result")
    .getByRole("button", { name: /Horoscope Report/ })
    .click();
  await page.getByText("Use temporary birth details").click();
  await expect(page.locator("input[type=date]")).toHaveValue("1952-01-28");
  await page.getByRole("button", { name: "Create report" }).click();
  const overview = page.getByTestId("personal-overview");
  await expect(overview.getByText(/D9 · Navamsa/)).toBeVisible();
  await overview
    .getByRole("button", { name: "A conversation", exact: true })
    .click();
  await expect(overview).toContainText("Write down your main question");
  await overview.getByRole("button", { name: "±30", exact: true }).click();
  await expect(overview).toContainText("Could change");
  await overview.getByText("Advanced").click();
  await overview.getByText("English + සිංහල").click();
  await page.emulateMedia({ media: "print" });
  await expect(overview.locator('[lang="si"] h3').first()).toBeVisible();
  await expect(overview).not.toContainText("6.9271");
  expect((await page.pdf({ format: "A4" })).length).toBeGreaterThan(5000);
  expect(page.url()).not.toContain("1952");
});

test("keep a valid comparison when widening the range", async ({ page }) => {
  await page.goto("/en/birth-chart");
  await expect(page.getByText(/Asia\/Colombo/).first()).toBeVisible();
  await page.locator("input[type=date]").fill("1952-01-28");
  await page.locator("input[type=time]").fill("17:45");
  await page.getByText("Check nearby transitions").click();
  await page.getByText("Compare charts", { exact: true }).click();
  const comparison = page.getByTestId("chart-comparison");
  await expect(comparison).toBeVisible();
  await page.getByText("±60 min", { exact: true }).first().click();
  await expect(comparison).toBeVisible();
  await page.getByRole("button", { name: "+ Selected time B" }).click();
  await page.getByText("Compare charts", { exact: true }).click();
  await expect(
    comparison.locator("tbody tr").first().locator("td"),
  ).toHaveCount(3);
});
