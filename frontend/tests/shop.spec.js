import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
const btn = (page, name) => page.getByRole("button", { name, exact: true });
const review = async (page) => {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
};
async function navigate(page, name) {
  await expect(page.locator(".ops header")).toBeVisible();
  const menu = btn(page, "Open menu");
  if (await menu.isVisible()) await menu.click();
  await page
    .locator("aside")
    .getByRole("button", { name, exact: !["Inventory"].includes(name) })
    .click();
}
for (const [device, width, height] of [
  ["desktop", 1440, 1000],
  ["mobile", 390, 844],
]) {
  test(device + " shop to fulfillment and inventory", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const click = (name) => btn(page, name).click();
    const nav = (name) => navigate(page, name);
    async function shot(name, fullPage = false) {
      await page.mouse.move(0, 0);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          ["objects.png", "room.png"].map(async (file) => {
            const i = new Image();
            i.src = "/images/" + file;
            await i.decode();
          }),
        );
      });
      await review(page);
      if (process.env.CAPTURE)
        await page.screenshot({
          path: "../docs/screenshots/" + device + "/" + name + ".png",
          animations: "disabled",
          fullPage,
        });
    }
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator(".tile")).toHaveCount(9);
    await shot("01-storefront");
    await shot("02-collection", true);
    await click("Save Cove Dining Chair");
    await click("Saved items");
    await expect(page.locator(".tile")).toHaveCount(1);
    await click("Shop");
    await click("Add Cove Dining Chair");
    await click("Continue shopping");
    await page.locator(".piece").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await shot("03-product");
    await click("Toggle detail view");
    await click("Increase quantity");
    await click("Add to bag");
    await shot("04-bag");
    await click("Checkout");
    await shot("16-sign-in");
    await click("Try demo shopper");
    await expect(page.getByLabel("Delivery address")).toBeVisible();
    await shot("05-checkout");
    await page.getByLabel("Payment simulation").selectOption("DECLINE");
    await click("Place order");
    await expect(page.getByRole("alert")).toContainText("declined");
    await page.getByLabel("Payment simulation").selectOption("APPROVE");
    await click("Place order");
    await expect(page.getByText("Order confirmed")).toBeVisible();
    await expect(page.getByText("$641", { exact: true })).toBeVisible();
    await expect(page.locator(".timeline div")).toHaveCount(1);
    await shot("06-confirmation");
    await click("View my orders");
    const order = await page
      .locator(".orderline")
      .first()
      .locator("b")
      .first()
      .innerText();
    await shot("07-my-orders");
    await click("Admin demo");
    await expect(page.locator(".metrics")).toBeVisible();
    await shot("08-dashboard", true);
    expect(await page.locator(".orderline").first().innerText()).toContain(
      order,
    );
    await nav("Orders");
    await shot("09-orders", true);
    await page.getByLabel("Search orders").fill(order);
    await page.locator(".orderline").first().click();
    await click("Mark as packing");
    await expect(btn(page, "Mark as shipped")).toBeVisible();
    await expect(page.locator(".timeline div")).toHaveCount(2);
    await shot("10-fulfillment");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".invoice")).toBeVisible();
    await expect(page.locator(".noPrint")).not.toBeVisible();
    await shot("17-invoice", true);
    await page.emulateMedia({ media: "screen" });
    await click("Close");
    await nav("Inventory");
    const lamp = page
      .locator(".stockline")
      .filter({ hasText: "Luma Table Lamp" });
    await expect(lamp).toContainText("16 in stock");
    await shot("11-inventory", true);
    await lamp.getByText("Adjust").click();
    await page.getByLabel("Quantity change").fill("5");
    await page.getByLabel("Reason").fill("Studio delivery");
    await shot("12-restock");
    await click("Save changes");
    await expect(lamp).toContainText("21 in stock");
    await nav("Customers");
    await expect(page.locator(".person")).toHaveCount(8);
    await shot("13-customers", true);
    await nav("Event log");
    await expect(page.getByText(/Studio delivery/)).toBeVisible();
    await shot("14-audit");
    await nav("View storefront");
    await click("My orders");
    await page.locator(".orderline").first().click();
    await click("Cancel order");
    await click("Confirm cancellation and refund");
    await expect(page.getByText("Refunded · USD")).toBeVisible();
    await expect(page.locator(".timeline div")).toHaveCount(3);
    await shot("15-refund");
    await click("Close");
    await click("Admin demo");
    await nav("Inventory");
    await expect(lamp).toContainText("23 in stock");
    expect(errors).toEqual([]);
  });
}
test("registered shopper cannot mutate a product; session survives reload", async ({
  page,
}) => {
  await page.goto("/");
  await btn(page, "Sign in").click();
  await btn(page, "Create an account").click();
  const email = randomUUID() + "@example.com",
    password = randomUUID();
  await page.getByLabel("Full name").fill("Casey Ellis");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(password);
  await btn(page, "Create account").click();
  await expect(btn(page, "Account")).toBeVisible();
  await page.reload();
  await btn(page, "Account").click();
  await expect(page.getByText(email)).toBeVisible();
  const session = await (await page.request.get("/api/session")).json();
  expect(
    (
      await page.request.post("/api/admin/products", {
        headers: { "X-CSRF-TOKEN": session.csrf },
        data: {},
      })
    ).status(),
  ).toBe(403);
  await btn(page, "Sign out").click();
  await btn(page, "Sign in").click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(password);
  await page.locator("form button").click();
  await expect(btn(page, "Account")).toBeVisible();
});
test("staff can view operations but cannot edit product definitions", async ({
  page,
}) => {
  await page.goto("/");
  await btn(page, "Admin demo").click();
  await navigate(page, "Staff demo");
  await expect(page.getByText("Staff · Demo")).toBeVisible();
  await navigate(page, "Inventory");
  await expect(btn(page, "New product")).toHaveCount(0);
  await expect(btn(page, "Adjust").first()).toBeVisible();
  const session = await (await page.request.get("/api/session")).json();
  expect(
    (
      await page.request.post("/api/admin/products", {
        headers: { "X-CSRF-TOKEN": session.csrf },
        data: {},
      })
    ).status(),
  ).toBe(403);
});
test("catalog and dashboard fit small and mid-size windows", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".tile")).toHaveCount(9);
  for (const width of [320, 480, 768, 1024, 1080]) {
    await page.setViewportSize({ width, height: 800 });
    await review(page);
  }
  await btn(page, "Admin demo").click();
  await expect(page.locator(".metrics")).toBeVisible();
  for (const width of [320, 480, 768, 1024, 1080]) {
    await page.setViewportSize({ width, height: 800 });
    await review(page);
  }
});

test("manage products, customer address and catalog filters", async ({
  page,
}) => {
  const click = (name) => btn(page, name).click();
  await page.goto("/");
  await click("Lighting");
  await expect(page.locator(".tile")).toHaveCount(2);
  await page.getByLabel("Search pieces").fill("halo");
  await expect(page.locator(".tile")).toHaveCount(1);
  await click("Admin demo");
  await navigate(page, "Inventory");
  await click("New product");
  const field = (label) => page.getByLabel(label, { exact: true });
  await field("Name").fill("Reed chair");
  await field("SKU").fill("OF-900");
  await field("Category").fill("Seating");
  await field("Description").fill("Oak and rush");
  await field("Price (USD)").fill("399.95");
  await page.locator(".photos button").nth(1).click();
  await click("Save changes");
  const row = page.locator(".stockline").filter({ hasText: "Reed chair" });
  await expect(row).toBeVisible();
  await row.getByText("Adjust").click();
  await field("Quantity change").fill("10");
  await field("Reason").fill("First delivery");
  await click("Save changes");
  await expect(row).toContainText("10 in stock");
  await click("Edit Reed chair");
  await field("Name").fill("Reed armchair");
  await click("Save changes");
  await expect(page.getByText("Reed armchair")).toBeVisible();
  await navigate(page, "Customers");
  await click("Add customer");
  await field("Name").fill("Dani Winter");
  await field("Email").fill("dani@example.com");
  await field("Address").fill("222 Silver Grove, Eugene, OR");
  await click("Save changes");
  await page.getByText("Dani Winter").click();
  await field("Address").fill("210 Maple Rd, Eugene, OR");
  await click("Save changes");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await navigate(page, "View storefront");
  await page.getByLabel("Search pieces").fill("reed");
  await expect(page.locator(".piece")).toContainText("$399.95");
});
