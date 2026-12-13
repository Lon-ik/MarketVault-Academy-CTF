import { useState } from "react";
import Dialog from "./Dialog";
import { primers } from "../primers";
import { examples } from "../examples";
import { request } from "../api";
import { moduleFor } from "../guidance";
import CodeBlock from "./CodeBlock";
import Icon from "./Icon";

function WithLinks({ text }) {
  const parts = String(text || "").split(/(https?:\/\/[^\s<>"']+)/g);
  return (
    <p className="hint-copy">
      {parts.map((part, index) => {
        if (index % 2 === 0) return part;
        const href = part.replace(/[.,;:!?)]+$/, "");
        return <span key={index}><a href={href} target="_blank" rel="noreferrer">{href}</a>{part.slice(href.length)}</span>;
      })}
    </p>
  );
}

const TABS = [
  { id: 1, label: "Подсказка 1" },
  { id: 2, label: "Подсказка 2" },
  { id: 3, label: "Разбор" },
];

export default function HintModal({ open, slug, category, onClose, onHint }) {
  const [tab, setTab] = useState(1);
  const [hints, setHints] = useState(null);
  const [solution, setSolution] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const module = moduleFor(category);
  const primer = primers[slug];
  const topic = examples[slug];

  if (!open) return null;

  async function loadHint(level) {
    setLoading(true);
    setError("");
    try {
      const data = await request("/api/academy/challenges/" + slug + "/hints?level=" + level);
      setHints(data);
      onHint();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function reveal() {
    setLoading(true);
    setError("");
    try {
      const data = await request("/api/academy/challenges/" + slug + "/reveal", { method: "POST" });
      setSolution(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
      <Dialog className="modal" label="Подсказки и разбор" onClose={onClose}>
        <div className="modal__head">
          <div>
            <p className="eyebrow">Помощь</p>
            <h2 id="hint-title">Подсказки и разбор</h2>
          </div>
          <button
            className="icon-btn"
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="tabs" role="group" aria-label="Уровень помощи">
          {TABS.map(function (item) {
            return (
              <button
                key={item.id}
                type="button"
                disabled={loading}
                aria-pressed={tab === item.id}
                className={tab === item.id ? "tab is-active" : "tab"}
                onClick={() => { setTab(item.id); setError(""); }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="modal__body">
          {error ? <p className="alert alert--error" role="alert">{error}</p> : null}

          {tab < 3 && (
            <div className="stack">
              <div className="lesson-text">
                <h3>{tab === 1 ? topic?.term || "Разберитесь в условии" : "Пример из магазина"}</h3>
                <p>{tab === 1 ? topic?.meaning || module.idea : topic?.situation || module.why}</p>
              </div>
              {hints?.["hint_" + tab] ? (
                <>
                  <div className="lesson-text">
                    <h3>{tab === 1 ? "С чего начать" : "На что обратить внимание"}</h3>
                    <WithLinks text={hints["hint_" + tab]} />
                  </div>
                  <div className="callout">
                    <strong>{tab === 1 ? "Основное правило" : "Как проверить своё понимание"}</strong>
                    <p>{tab === 1 ? primer?.[1] || module.check[0] : topic?.question || module.check[1]}</p>
                    {tab === 2 && topic && (
                      <details className="guide-answer">
                        <summary>Объяснить ответ</summary>
                        <p>{topic.answer ? "Да. " : "Нет. "}{topic.explanation}</p>
                      </details>
                    )}
                  </div>
                  {tab === 1 ? <button className="btn btn--ghost" onClick={() => setTab(2)}>Ко второй подсказке</button>
                    : <button className="btn btn--ghost" onClick={onClose}>Вернуться к заданию</button>}
                </>
              ) : (
                <>
                  <div className="callout">
                    <strong>{tab === 1 ? "Вопрос для разминки" : "Примените правило к примеру"}</strong>
                    <p>{tab === 1 ? primer?.[0] || module.check[0] : primer?.[1] || module.idea}</p>
                  </div>
                  <p className="meta-text">Подсказка {tab} засчитается только после нажатия кнопки. Полный разбор открывается отдельно.</p>
                  <button className="btn" type="button" disabled={loading} onClick={() => loadHint(tab)}>
                    {loading ? "Загрузка…" : "Открыть подсказку " + tab}
                  </button>
                </>
              )}
            </div>
          )}

          {tab === 3 ? (
            <div className="stack">
              {!solution ? (
                <>
                  <p className="muted">
                    В разборе есть готовое решение и пример исправления. Просмотр сохранится в прогрессе.
                  </p>
                  <button className="btn btn--danger" type="button" onClick={reveal} disabled={loading}>
                    {loading ? "Открываю…" : "Показать разбор"}
                  </button>
                </>
              ) : (
                <>
                  <CodeBlock title="Пример из задания" code={solution.solution_payload} />
                  <CodeBlock title="Уязвимый код" code={solution.vulnerable_code} />
                  <CodeBlock title="Исправленный код" code={solution.secure_code} />
                </>
              )}

              <h3>Что проверить в защите</h3>
              <ul className="learn-list">
                {module.defense.map(function (item, index) {
                  return <li key={index}>{item}</li>;
                })}
              </ul>
            </div>
          ) : null}
        </div>
      </Dialog>
  );
}
