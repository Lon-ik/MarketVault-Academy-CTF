// Interaction checks against the production bundle and local fixtures only.
const assert = require("node:assert/strict");
const { chromium, firefox } = require("playwright");
const { setup, measure, origin, challenges } = require("./layout.cjs");

async function main() {
  const browser = await (process.env.BROWSER === "firefox" ? firefox : chromium).launch({headless:false});
  try {
    const page = await setup(browser, false, "dark");
    const button = name => page.getByRole("button", { name, exact: true });
    const click = async target => {
      if (process.env.DEBUG_FLOWS) console.log(String(target));
      await target.scrollIntoViewIfNeeded();
      await target.click({delay: 65});
    };
    const close = async () => {
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({state:"detached"});
    };
    const visit = async url => {
      await page.goto(origin + url);
      await page.locator("h1").first().waitFor({state:"attached"});
    };
    await page.setViewportSize({width:360, height:800});
    await visit("/path");
    await click(page.locator(".demo-row button").first());
    await click(button("Войти"));
    await page.waitForURL(origin + "/path");
    await page.locator(".path-step").first().waitFor();
    assert.equal(await page.locator(".path-step").count(), 32);
    assert.equal(await page.locator(".path-track").count(), 5);
    await click(button("Меню"));
    await measure(page, "menu");
    await click(button("Прогресс и задания"));
    await measure(page, "progress");
    await close();
    await visit("/");
    await click(page.locator(".favorite-btn").first());
    await click(button("Меню"));
    await click(page.getByRole("link", {name: "Избранное", exact: true}));
    await page.waitForURL(origin + "/?saved=1");
    assert.equal(await page.locator(".product-card").count(), 1);
    await visit("/");
    const search = page.getByRole("searchbox", {name: "Поиск по каталогу"});
    await search.pressSequentially("Aurora X", {delay: 60});
    await page.locator(".product-card").last().waitFor();
    assert.equal(await page.locator(".product-card").count(), 1);
    await click(page.locator(".product-card h3 a"));
    await page.locator(".buy-row").waitFor();
    await page.goBack();
    await page.locator(".product-card").first().waitFor();
    assert.equal(await search.inputValue(), "Aurora X");
    await visit("/checkout");
    await click(button("Добавить товар"));
    assert.equal(await page.locator(".picker-item").count(), 17);
    await measure(page, "picker");
    await click(button("Скрыть каталог"));
    const pay = button("Оплатить с кошелька");
    assert.ok(await pay.isDisabled());
    await click(button("Подтвердить заказ"));
    await button("Заказ подтверждён").waitFor();
    assert.ok(await pay.isEnabled());
    await click(button("Больше"));
    await page.locator(".qty span").filter({hasText:"3"}).waitFor();
    assert.ok(await pay.isDisabled());
    console.log("Login, return route, catalog, favorites, cart and mobile menus OK");

    let count = 0;
    page.on("request", req => { if (req.url().includes("/hints?")) count++; });
    for (const [i, lesson] of challenges.entries()) {
      await page.setViewportSize({width:i % 2 ? 320 : 390, height:740});
      await visit("/challenge/" + lesson.slug);
      assert.equal(await page.locator("h1").textContent(), lesson.title);
      await click(page.locator("main").getByRole("button", {name: "Инструктор"}));
      await page.locator(".lesson-steps").waitFor();
      assert.equal(await page.locator(".lesson-steps button").count(), 3);
      assert.equal(await page.locator(".modal__body h2").textContent(), lesson.title);
      if (i === 0) {
        await measure(page, "instructor-mobile");
        await page.setViewportSize({width:1280, height:900});
        await measure(page, "instructor");
        await page.setViewportSize({width:390, height:740});
      }
      await click(button("Разобрать пример"));
      if (!i) await measure(page, "example");
      await click(button("Проверить себя"));
      await click(button("Да"));
      await page.locator("dialog [role=status]").waitFor();
      const feedback = () => page.locator("dialog [role=status] strong").textContent();
      const firstAnswer = await feedback();
      await click(button("Нет"));
      assert.notEqual(await feedback(), firstAnswer);
      if (!i) await measure(page, "check");
      await close();
      await click(button("Подсказки и разбор"));
      assert.equal(count, i * 2);
      if (!i) await measure(page, "hints");
      await click(button("Открыть подсказку 1"));
      await page.locator(".hint-copy a").waitFor();
      if (!i) await measure(page, "long-hint");
      await click(button("Ко второй подсказке"));
      await click(button("Открыть подсказку 2"));
      await page.getByText("Вторая подсказка", {exact:true}).waitFor();
      await click(page.locator("dialog summary"));
      await page.locator(".guide-answer p").waitFor();
      await close();
      await click(button("Подсказки и разбор"));
      await page.getByText("Вторая подсказка", {exact:true}).waitFor();
      await close();
      assert.equal(count, (i + 1) * 2);
    }
    console.log(challenges.length, "lessons and instructor dialogs,", count, "hint levels OK");
  } finally { await browser.close(); }
}

main().catch(e => { console.error(String(e).slice(0,800)); process.exitCode = 1; });
