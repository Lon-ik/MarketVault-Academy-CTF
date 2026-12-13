import { CATEGORY_MODULES, METHOD, TRACKS, SERVICE_META } from "./learn";

const FALLBACK = {
  idea: "Разберите поведение сервиса и найдите место, где ввод пользователя влияет на логику или на другой интерпретатор.",
  why: "Даже небольшая ошибка в проверке ввода может открыть доступ к данным или выполнению кода.",
  steps: [
    "Опишите нормальный сценарий работы и его параметры.",
    "Меняйте по одному значению и следите за ответом.",
    "Зафиксируйте точную последовательность, которая ломает ожидаемое поведение.",
  ],
  check: ["Какой параметр влияет на результат?", "Что меняется в ответе при некорректном значении?"],
  tools: ["Браузер DevTools", "curl", "Burp Suite"],
  refs: [{ label: "OWASP Web Security Testing Guide", url: "https://owasp.org/www-project-web-security-testing-guide/" }],
  defense: ["Проверять ввод по белому списку на сервере.", "Не доверять данным клиента в решениях о доступе."],
};

export function moduleFor(category) {
  return CATEGORY_MODULES[category] || FALLBACK;
}

export function trackForSlug(slug) {
  return TRACKS.find((track) => track.slugs.includes(slug)) || null;
}

export function serviceMeta(service) {
  return (
    SERVICE_META[service] || {
      title: service,
      short: service,
      text: "Внутренний сервис учебного стенда.",
    }
  );
}

export function trackProgress(track, challenges) {
  const items = (challenges || []).filter((item) => track.slugs.includes(item.slug));
  const solved = items.filter((item) => item.is_solved).length;
  return { solved, total: items.length, items };
}

export { METHOD };
