// Run after npm run build in services/frontend. No live services or accounts required.
const { chromium, firefox } = require("playwright");
const { existsSync } = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const dist = path.resolve(__dirname, "../../services/frontend/dist");
const origin = "https://marketvault.test";
const demo = { username: "student", role: "student", email: "student@example.test" };
const shops = ["Aurora Store", "Nimbus Tech", "Pulse Audio", "Chrono Wear", "NetCore Networks", "ViewMax Displays"]
  .map((title, i) => ({ id: i + 1, title, owner: ["alice", "bob", "carol", "dave", "erin", "frank"][i], description: "Магазин электроники и аксессуаров" }));
const products = [
  [3, "Клавиатура KeyForge", "Аксессуары", 5, "p3-keyforge.jpg", 8990, 8, "Механическая клавиатура с подсветкой и съёмным кабелем.", { "Подключение": "USB-C", "Свитчи": "Tactile Brown" }],
  [20, "Повербанк Volt 20000", "Аксессуары", 2, "p20-volt.jpg", 4490, 40, "Внешний аккумулятор с быстрой зарядкой и индикатором остатка.", { "Ёмкость": "20 000 мАч", "Мощность": "65 Вт" }],
  [7, "Чехол для смартфона", "Аксессуары", 0, "u7-case.jpg", 1490, 40, "Силиконовый чехол с защитой камеры и мягким внутренним слоем.", { "Материал": "Силикон" }],
  [8, "Монитор ViewMax 27 4K", "Мониторы", 5, "u8-viewmax.jpg", 28999, 6, "27-дюймовый 4K-монитор с регулировкой высоты.", { "Матрица": "IPS", "Диагональ": "27″" }],
  [14, "Наушники Studio One", "Наушники", 2, "u14-studio-one.jpg", 24990, 9],
  [2, "Наушники Pulse Pro", "Наушники", 2, "u2-pulse-pro.jpg", 12999, 12, "Накладные наушники с активным шумоподавлением и кейсом.", { "Тип": "Накладные", "Цвет": "Чёрный" }],
  [13, "Наушники Pulse Air", "Наушники", 2, "u13-pulse-air.jpg", 12990, 25],
  [12, "Ноутбук Vector Gaming 16", "Ноутбуки", 1, "u12-vector-16.jpg", 189990, 4],
  [11, "Ноутбук Nimbus 14", "Ноутбуки", 1, "u11-nimbus-14.jpg", 119990, 6],
  [19, "Планшет Slate 11", "Планшеты", 0, "u19-slate-11.jpg", 44990, 12],
  [18, "Роутер MeshLink 3-pack", "Роутеры", 4, "u18-meshlink.jpg", 21990, 7],
  [17, "Роутер NetCore AX3000", "Роутеры", 4, "u17-netcore.jpg", 9990, 18],
  [9, "Смартфон X-200 Pro", "Смартфоны", 0, "u9-x200-pro.jpg", 89990, 1],
  [1, "Смартфон Aurora X 256 ГБ", "Смартфоны", 0, "u1-aurora-x.jpg", 39999, 5, "Флагман с титановым корпусом, экраном 120 Гц и быстрой зарядкой.", { "Цвет": "Графит", "Модель": "X".repeat(48) }],
  [10, "Смартфон Aurora Lite", "Смартфоны", 0, "u10-aurora-lite.jpg", 34990, 14],
  [15, "Умные часы Chrono S2", "Умные часы", 3, "u15-chrono-s2.jpg", 27990, 11],
  [16, "Умные часы FitBand Active", "Умные часы", 3, "p16-fitband.jpg", 8990, 0],
].map(([id, title, category, shop, file, price, stock, description, specs]) => ({
  id, title, category, shop: shops[shop], seller: shops[shop].owner, price: price * 100,
  stock, image_url: "/products/" + file, description, specs,
}));
const first = products.find(item => item.id === 1);
const slug = "graphql-introspection";
const challenges = require("./lessons.json").map((lesson, i) => ({
  ...lesson, is_solved: i === 2, hints_used: 0,
  description: "Изучите поведение приложения при работе с каталогом и запишите наблюдения.",
}));
const routes = {
  login: "/login", register: "/register", shop: "/", grid: "/", list: "/", product: "/product/1", checkout: "/checkout",
  oldRanking: "/leaderboard", profile: "/profile", support: "/support", search: "/search?q=каталог", tasks: "/challenges",
  path: "/path", track: "/track/recon", task: "/challenge/" + slug, missing: "/missing",
};
function fixtures() {
  let quantity = 2;
  return (req) => {
    const url = new URL(req.url()).pathname.slice(4);
    if (url.startsWith("/cart")) {
      if (url === "/cart/items") quantity++;
      if (url === "/cart/items/1") quantity = req.method() === "DELETE" ? 0 : req.postDataJSON().quantity;
      if (url === "/cart/checkout") {
        quantity = 0;
        return { orderId: 1, total: first.price, balance: 0 };
      }
      const total = quantity * first.price;
      const item = { ...first, productId: 1, quantity, sum: total };
      return { items: quantity ? [item] : [], count: quantity, total };
    }
    if (url.endsWith("/hints")) {
      return {
        hint_1: "Длинная ссылка https://example.test/" + "a".repeat(100),
        hint_2: req.url().endsWith("level=2") ? "Вторая подсказка" : null,
      };
    }
    return {
      "/session/login": { access_token: "fixture", user: demo },
      "/auth/me": { user: demo }, "/shops": { shops },
      "/products": { products, categories: [...new Set(products.map(p => p.category))] },
      "/products/1": first,
      "/products/1/reviews": { reviews: [{ id: 1, author: "student", rating: 5, likes: 12, dislikes: 0, created_at: "2026-01-21", body: "A".repeat(156) }] },
      "/wallet": { balance: 50000000, redeemed: [] },
      "/support/history": { messages: [{ role: "user", text: "B".repeat(150) }, { role: "assistant", text: "Ответ поддержки" }] },
      "/academy/challenges": { challenges },
      "/academy/progress": { solved: 1, total: challenges.length },
    }[url] || {};
  };
}

async function setup(browser, authenticated, theme) {
  const localStorage = [{ name: "mv_theme", value: theme }];
  if (authenticated) localStorage.push({ name: "mv_token", value: "fixture" });
  const page = await browser.newPage({
    storageState: { cookies: [], origins: [{ origin, localStorage }] }, reducedMotion: "reduce",
  });
  const api = fixtures();
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.startsWith("/api/")) return route.fulfill({ json: api(req) });
    const asset = req.resourceType() === "document" ? "/index.html" : url.pathname;
    return route.fulfill({ path: path.join(dist, asset) });
  });
  page.on("pageerror", e => { console.error(e); process.exitCode = 1; });
  page.setDefaultTimeout(5000);
  return page;
}

async function measure(page, screen) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const width = document.documentElement.clientWidth;
    const issues = new Set();
    if (document.documentElement.scrollWidth > width + 1) issues.add("document");
    for (const element of document.querySelectorAll("body *")) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || element.closest(".visually-hidden,pre,[hidden]")) continue;
      if (rect.left < -1 || rect.right > width + 1 ||
          (element.clientWidth && element.scrollWidth > element.clientWidth + 2 && !element.matches("input,textarea,select"))) {
        issues.add(element.className || element.tagName);
      }
    }
    const header = document.querySelector(".topbar");
    const search = document.querySelector(".catalog-search input");
    if (header && search && header.getBoundingClientRect().bottom + 1 < search.getBoundingClientRect().bottom) {
      issues.add("search outside header");
    }
    for (const icon of document.querySelectorAll(".input-icon > svg")) {
      const field = icon.nextElementSibling.getBoundingClientRect();
      const bounds = icon.getBoundingClientRect();
      if (bounds.top < field.top || bounds.bottom > field.bottom) issues.add("misaligned input icon");
    }
    return [...issues];
  });
  if (overflow.length) {
    console.error(screen, overflow.join(", "));
    process.exitCode = 1;
  }
  if (process.env.SHOTS) await page.screenshot({path: path.join(process.env.SHOTS, screen + ".png")});
}

async function main() {
  assert.ok(existsSync(path.join(dist, "index.html")), "Build services/frontend first");
  const browser = await (process.env.BROWSER === "firefox" ? firefox : chromium).launch({headless: false});
  let count = 0;
  try {
    for (const theme of (process.env.THEMES || "dark light").split(" ")) {
      const guest = await setup(browser, false, theme);
      const member = await setup(browser, true, theme);
      for (const name of (process.env.PAGES || Object.keys(routes).join(" ")).split(" ")) {
        const page = ["login", "register"].includes(name) ? guest : member;
        await page.goto(origin + routes[name]);
        await page.locator("h1").first().waitFor({ state: "attached" });
        if (["shop", "grid", "list"].includes(name)) {
          await page.getByRole("button", { name: {shop:"Витрина", grid:"Плитка", list:"Список"}[name], exact: true }).click({delay: 80});
        }
        for (const size of (process.env.SIZES || "320x568 390x844 640x360 768x1024 1024x768 1280x720 1920x1080").split(" ")) {
          const [width, height] = size.split("x").map(Number);
          await page.setViewportSize({ width, height });
          await measure(page, [name, theme, size].join("-"));
          count++;
        }
      }
      await guest.close();
      await member.close();
    }
    console.log(count, "layout checks");
  } finally { await browser.close(); }
}

module.exports = { setup, measure, origin, challenges };
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
