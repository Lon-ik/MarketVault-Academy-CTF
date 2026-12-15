// Public metadata + untrusted, browser-local completion marks. No transport
// or account binding. The course explanations stay in the lazy lesson chunk.
export const LESSONS_PATH = "/challenges/lessons";
export const DEFENSIVE_PROGRESS_EVENT = "mv:defensive-progress-changed";
export const DEFENSIVE_SERVICE = "__mv_scenario_lessons";
export const DEFENSIVE_COOKIE = "mv_defensive_lessons_v2";
const LEGACY_COOKIE = "mv_defensive_lessons_v1";
export const DEFENSIVE_CARDS = [
  {
    "id": "sqli-name",
    "topic": "sqli",
    "label": "SQLi",
    "title": "Имя с апострофом",
    "level": "Основа",
    "difficulty": "easy",
    "time": 3,
    "goal": "Сохранить точный поиск и отделить значение от команды для базы."
  },
  {
    "id": "xss-text",
    "topic": "xss",
    "label": "XSS",
    "title": "Отзыв, который должен остаться текстом",
    "level": "Основа",
    "difficulty": "easy",
    "time": 3,
    "goal": "Выбрать безопасный способ вывода и сохранить отзыв без потерь."
  },
  {
    "id": "xss-source",
    "topic": "xss",
    "label": "XSS",
    "title": "Три пути до одного экрана",
    "level": "Сложнее",
    "difficulty": "medium",
    "time": 5,
    "goal": "Различить хранение, отражение и обработку данных в браузере."
  },
  {
    "id": "graphql-field",
    "topic": "graphql",
    "label": "GraphQL",
    "title": "Чей заказ и чьё поле?",
    "level": "Основа",
    "difficulty": "easy",
    "time": 4,
    "goal": "Развести проверку заказа и проверку отдельного поля."
  },
  {
    "id": "graphql-cost",
    "topic": "graphql",
    "label": "GraphQL",
    "title": "Право на поле не отменяет лимит",
    "level": "Сложнее",
    "difficulty": "medium",
    "time": 4,
    "goal": "Не подменять проверку доступа проверкой нагрузки."
  },
  {
    "id": "access-return",
    "topic": "access",
    "label": "Права доступа",
    "title": "Читать возврат — не значит менять его",
    "level": "Основа",
    "difficulty": "easy",
    "time": 4,
    "goal": "Выбрать серверное правило, которое учитывает объект и действие."
  },
  {
    "id": "session-change",
    "topic": "session",
    "label": "Сессии и CSRF",
    "title": "Корзина переживает вход, идентификатор — нет",
    "level": "Сложнее",
    "difficulty": "medium",
    "time": 4,
    "goal": "Обновить сессию при входе и не потерять обычный сценарий покупателя."
  },
  {
    "id": "csrf-intent",
    "topic": "session",
    "label": "Сессии и CSRF",
    "title": "Подтверждение доставки",
    "level": "Основа",
    "difficulty": "easy",
    "time": 4,
    "goal": "Проверить намерение при изменении заказа отдельно от входа."
  }
];
export const DEFENSIVE_TOTAL = DEFENSIVE_CARDS.length;

export function defensiveLessonUrl(id) {
  return LESSONS_PATH + "?lesson=" + id;
}
function cookieText() {
  try { return document.cookie; } catch { return ""; }
}
function allowedIds(ids) {
  const values = new Set(ids);
  return DEFENSIVE_CARDS.map(item => item.id).filter(value => values.has(value));
}
function cookieIds(raw, key) {
  const prefix = key + "=";
  const ids = String(raw ?? "").split(";").map(item => item.trim())
    .filter(item => item.startsWith(prefix) && item.length <= prefix.length + 200)
    .flatMap(item => item.slice(prefix.length).split("."));
  return allowedIds(ids);
}
export function readDefensiveProgress(raw = cookieText()) {
  const ids = cookieIds(raw, DEFENSIVE_COOKIE);
  return { ids, solved: ids.length, total: DEFENSIVE_TOTAL };
}
export function defensiveLessonPageMarks(raw = cookieText()) {
  return allowedIds([...cookieIds(raw, DEFENSIVE_COOKIE), ...cookieIds(raw, LEGACY_COOKIE)]);
}
function onLessonsPath() {
  if (typeof window === "undefined" || window.location.protocol === "file:") return false;
  const path = window.location.pathname;
  return path === LESSONS_PATH || path.startsWith(LESSONS_PATH + "/");
}
function cookieProtocol() {
  return window.location.protocol === "https:" ? "; Secure" : "";
}
function save(ids, legacy) {
  if (!onLessonsPath() || !ids.length) return;
  const before = readDefensiveProgress();
  try {
    if (ids.some(id => !before.ids.includes(id))) {
      document.cookie = DEFENSIVE_COOKIE + "=" + ids.join(".")
        + "; Path=/; Max-Age=15552000; SameSite=Lax" + cookieProtocol();
    }
    const after = readDefensiveProgress();
    if (ids.some(id => !after.ids.includes(id))) return;
    if (legacy.length) {
      // Only remove the old exercise marker after verifying every ID in v2.
      // Do not touch the main academy cookie or a different cookie path.
      document.cookie = LEGACY_COOKIE + "=; Path=" + LESSONS_PATH
        + "; Max-Age=0; SameSite=Lax" + cookieProtocol();
    }
    if (after.ids.some(id => !before.ids.includes(id))) {
      window.dispatchEvent(new Event(DEFENSIVE_PROGRESS_EVENT));
    }
  } catch { /* A blocked browser cookie must never erase the old marker. */ }
}
export function migrateDefensiveProgress() {
  const raw = cookieText();
  const ids = defensiveLessonPageMarks(raw);
  const old = cookieIds(raw, LEGACY_COOKIE);
  if (old.length) save(ids, old);
  return ids;
}
export function recordDefensiveLesson(id, currentMarks) {
  const raw = cookieText();
  const ids = allowedIds([...defensiveLessonPageMarks(raw), ...currentMarks, id]);
  save(ids, cookieIds(raw, LEGACY_COOKIE));
  return ids;
}
