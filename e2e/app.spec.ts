import { expect, test } from "@playwright/test";

test.describe("AL-Z Web end-to-end flows", () => {
  test("computes manual Z-score locally with zero console errors or leaked marks", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const outboundRequests: { method: string; search: string; body: string }[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("request", (req) => {
      outboundRequests.push({
        method: req.method(),
        search: new URL(req.url()).search,
        body: req.postData() ?? "",
      });
    });

    await page.goto("/");

    const cards = page.locator(".subject-card");
    await cards.nth(0).locator('input[placeholder="0 – 100"]').fill("70");
    await cards.nth(0).locator('input[placeholder="e.g. 42.5"]').fill("40");
    await cards.nth(0).locator('input[placeholder="e.g. 16.5"]').fill("15");

    await cards.nth(1).locator('input[placeholder="0 – 100"]').fill("75");
    await cards.nth(1).locator('input[placeholder="e.g. 42.5"]').fill("45");
    await cards.nth(1).locator('input[placeholder="e.g. 16.5"]').fill("15");

    await cards.nth(2).locator('input[placeholder="0 – 100"]').fill("80");
    await cards.nth(2).locator('input[placeholder="e.g. 42.5"]').fill("50");
    await cards.nth(2).locator('input[placeholder="e.g. 16.5"]').fill("15");

    await expect(page.locator(".result-value")).toHaveText("2.0000");
    await expect(page.locator(".result-card")).toContainText("User-supplied parameters");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    // Ensure entered marks never leave the device in query strings or request bodies
    for (const req of outboundRequests) {
      expect(req.method).toBe("GET");
      expect(req.search).not.toMatch(/mark|\b(70|75|80)\b/);
      expect(req.body).toBe("");
    }
  });

  test("rejects duplicate history family (25A + 25B)", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "All subjects (62)" }).click();

    await page.getByLabel("Subject 1").selectOption("25A");
    await page.getByLabel("Subject 2").selectOption("25B");

    await expect(page.locator(".result-error")).toContainText("History variants");
  });

  test("solves target Z-score for feasible and infeasible third marks", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Target Z Solver" }).click();

    await page.locator("#target-z-input").fill("2.0");
    const cards = page.locator(".subject-card");

    await cards.nth(0).locator('input[placeholder="0 – 100"]').fill("70");
    await cards.nth(0).locator('input[placeholder="e.g. 42.5"]').fill("40");
    await cards.nth(0).locator('input[placeholder="e.g. 16.5"]').fill("15");

    await cards.nth(1).locator('input[placeholder="0 – 100"]').fill("70");
    await cards.nth(1).locator('input[placeholder="e.g. 42.5"]').fill("40");
    await cards.nth(1).locator('input[placeholder="e.g. 16.5"]').fill("15");

    await cards.nth(2).locator('input[placeholder="e.g. 42.5"]').fill("40");
    await cards.nth(2).locator('input[placeholder="e.g. 16.5"]').fill("15");

    await expect(page.locator(".result-value")).toHaveText("70.00 / 100");
    await expect(page.locator(".result-card")).toContainText("Feasible within [0, 100]");

    await page.locator("#target-z-input").fill("4.0");
    await expect(page.locator(".result-warn")).toContainText("Outside [0, 100]");
  });

  test("renders synthetic scenario envelope demo with clear disclaimer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Scenario Envelope (Demo)" }).click();

    await expect(page.locator(".callout-warn")).toContainText("not a confidence interval");
    await expect(page.locator(".result-value")).toBeVisible();
    await expect(page.locator(".result-subvalue")).toHaveCount(2);
  });

  test("switches UI language between Sinhala, Tamil, and English and persists across reload", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.getByRole("button", { name: "සිංහල" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "si");
    await expect(page.locator("#calc-heading")).toContainText("Z-ලකුණු");
    await expect(page.locator(".callout-info")).toBeVisible();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "si");

    await page.getByRole("button", { name: "தமிழ்" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ta");
    await expect(page.locator("#calc-heading")).toContainText("Z-புள்ளி");

    await page.getByRole("button", { name: "EN" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".callout-info")).toHaveCount(0);
  });

  test("searches 62-code subject catalog and badges General English as supplementary", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "62 Subjects & Sources" }).click();

    await expect(page.locator(".dataset-status-box")).toContainText("Manual mode");

    const search = page.locator('input[type="search"]');
    await search.fill("25A");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr").first()).toContainText("History of India");

    await search.fill("General English");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr").first()).toContainText("Supplementary");
  });

  test("supports opt-in local storage persistence and clear local data", async ({ page }) => {
    await page.goto("/");

    const toggle = page.locator('.privacy-controls input[type="checkbox"]');
    await toggle.check();

    const firstMark = page.locator(".subject-card").nth(0).locator('input[placeholder="0 – 100"]');
    await firstMark.fill("88");
    await page.reload();

    await expect(
      page.locator(".subject-card").nth(0).locator('input[placeholder="0 – 100"]'),
    ).toHaveValue("88");

    await page.getByRole("button", { name: "Clear local data" }).click();
    await expect(
      page.locator(".subject-card").nth(0).locator('input[placeholder="0 – 100"]'),
    ).toHaveValue("");

    const saved = await page.evaluate(() => window.localStorage.getItem("alz.manualInputs.v1"));
    expect(saved).toBeNull();
  });
});
