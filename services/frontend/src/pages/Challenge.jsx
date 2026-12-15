import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { nextLesson } from "../study";
import { request } from "../api";
import DefenseLesson from "../components/DefenseLesson";
import CodeBlock from "../components/CodeBlock";
import HintModal from "../components/HintModal";
import Icon from "../components/Icon";
import Stars from "../components/Stars";
import { pointsFor } from "../game";
import { moduleFor, serviceMeta, trackForSlug } from "../guidance";

export default function ChallengePage() {
  const { slug } = useParams();
  const [challenge, setChallenge] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [solved, setSolved] = useState(false);
  const [error, setError] = useState("");
  const [flag, setFlag] = useState("");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const { openInstructor } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const helpOpen = params.has("help");

  function recordHint() {
    setChallenge(item => ({ ...item, hints_used: Number(item.hints_used || 0) + 1 }));
    window.dispatchEvent(new Event("mv:progress-changed"));
  }

  useEffect(
    function () {
      let active = true;
      request("/api/academy/challenges")
        .then(function (data) {
          if (!active) return;
          setCatalog(data.challenges);
          const found = data.challenges.find(function (item) { return item.slug === slug; });
          if (!found) {
            setError("Такого задания нет в каталоге.");
            return;
          }
          setChallenge(found);
          setSolved(Boolean(found.is_solved));
        })
        .catch(function (err) {
          if (active) setError(err.message);
        });
      return function () {
        active = false;
      };
    },
    [slug]
  );

  const module = useMemo(function () {
    return moduleFor(challenge ? challenge.category : "");
  }, [challenge]);

  const track = useMemo(function () {
    return trackForSlug(slug);
  }, [slug]);

  const position = useMemo(
    function () {
      if (!track) return null;
      const total = track.slugs.length;
      const index = track.slugs.indexOf(slug);
      return { total: total, index: index + 1 };
    },
    [track, slug]
  );

  async function submit(event) {
    event.preventDefault();
    if (!flag.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      await request("/api/academy/challenges/" + slug + "/solve", {
        method: "POST",
        body: JSON.stringify({ flag: flag.trim() }),
      });
      setSolved(true);
      setChallenge(function (previous) {
        return previous ? Object.assign({}, previous, { is_solved: true }) : previous;
      });
      setMessage({ type: "success", text: "Флаг принят, прогресс обновлён." });
      setFlag("");
      window.dispatchEvent(new Event("mv:progress-changed"));
    } catch (err) {
      const text = err.message === "wrong flag" ? "Флаг не подходит." : err.message;
      setMessage({ type: "error", text: text });
    } finally {
      setBusy(false);
    }
  }

  if (error && !challenge) {
    return (
      <div className="page">
        <div className="panel center-panel">
          <div className="panel__body stack">
            <h1>Задание не найдено</h1>
            <p className="muted">{error}</p>
            <Link className="btn btn--ghost" to="/challenges">
              Вернуться к списку заданий
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return <div className="loading-screen">Загружаю задание…</div>;
  }

  const meta = serviceMeta(challenge.service);
  const next = nextLesson(catalog, slug);
  const sameTrack = track && track.slugs.includes(next?.slug);

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Навигация">
        <Link to="/challenges">Задания</Link>
        <span>/</span>
        <Link to={track ? "/track/" + track.id : "/path"}>{track ? track.title : meta.title}</Link>
        {position ? (
          <>
            <span>/</span>
            <span>шаг {position.index} из {position.total}</span>
          </>
        ) : null}
      </nav>

      <header className="page-head">
        <div className="page-head__text">
          <p className="eyebrow">
            {meta.short} · {challenge.category}
          </p>
          <h1>{challenge.title}</h1>
          <div className="tag-row" style={{ marginTop: 10 }}>
            <Stars difficulty={challenge.difficulty} showLabel />
            <span className="chip chip--brand">{pointsFor(challenge)} XP</span>
            <span className={solved ? "chip chip--solved" : "chip chip--open"}>
              {solved ? "решено" : "не решено"}
            </span>
            <span className="chip chip--service">{meta.title}</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn--ghost" type="button" onClick={openInstructor}>
            <Icon name="academy" size={18} /> Инструктор
          </button>
          <button className="btn" type="button" onClick={() => setParams({ help: "1" }, { replace: true })}>
            <Icon name="info" size={17} /> Подсказки и разбор
          </button>
        </div>
      </header>

      <DefenseLesson slug={challenge.slug} />

      <div className="challenge-layout">
        <div className="stack">
          <section className="panel brief" id="brief">
            <div className="panel__head">
              <h2>Условие</h2>
            </div>
            <div className="panel__body stack">
              <p className="prose">{challenge.description}</p>
              <div className="callout">
                <strong>Класс уязвимости:</strong> {module.idea}
              </div>
              <p className="muted" style={{ fontSize: 13.5 }}>{module.why}</p>
            </div>
          </section>

          <details className="panel lesson-details">
            <summary>Методика и самопроверка</summary>
            <div className="panel__body">
              <div className="learn-grid">
                <div className="learn-block">
                  <h3>Порядок действий</h3>
                  <ol className="learn-list">
                    {module.steps.map(function (step, index) {
                      return <li key={index}>{step}</li>;
                    })}
                  </ol>
                </div>

                <div className="learn-block">
                  <h3>Вопросы для самопроверки</h3>
                  <ul className="learn-list learn-list--plain">
                    {module.check.map(function (item, index) {
                      return (
                        <li key={index}>
                          <span className="chip" style={{ marginRight: 8 }}>?</span>
                          {item}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="learn-block">
                  <h3>Инструменты</h3>
                  <div className="tag-row">
                    {module.tools.map(function (tool) {
                      return <span className="chip" key={tool}>{tool}</span>;
                    })}
                  </div>
                  <h3 style={{ marginTop: 14 }}>Ориентиры</h3>
                  <ul className="ref-list">
                    {module.refs.map(function (ref) {
                      return (
                        <li key={ref.url}>
                          <a href={ref.url} target="_blank" rel="noreferrer">{ref.label}</a>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="learn-block">
                  <h3>Как это чинится</h3>
                  <ul className="learn-list">
                    {module.defense.map(function (item, index) {
                      return <li key={index}>{item}</li>;
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </details>

          <details className="panel lesson-details">
            <summary>Что включить в отчёт</summary>
            <div className="panel__body">
              <ul className="learn-list">
                <li>Запрос и точный payload, который привёл к результату.</li>
                <li>Какая проверка на сервере отсутствовала или была неверной.</li>
                <li>Какую защиту вы бы добавили и как её проверить тестом.</li>
              </ul>
            </div>
          </details>
        </div>

        <aside className="challenge-side">
          <section className="panel flag-panel">
            <div className="panel__head">
              <h2>Флаг</h2>
            </div>
            <div className="panel__body">
              <p className="meta-text" style={{ marginBottom: 10 }}>
                Формат: <code>MV&#123;...&#125;</code>. Флаг появляется в ответе уязвимого сервиса.
              </p>
              <form onSubmit={submit}>
                <label className="field">
                  <span>Значение флага</span>
                  <input
                    value={flag}
                    onChange={function (event) { setFlag(event.target.value); }}
                    placeholder="MV{...}"
                    spellCheck={false}
                    required
                  />
                </label>
                <button className="btn btn--block" type="submit" disabled={busy || solved}>
                  {solved ? "Уже решено" : busy ? "Проверяю…" : "Отправить флаг"}
                </button>
              </form>
              {message ? (
                <p className={"alert alert--" + (message.type === "success" ? "success" : "error")} style={{ marginTop: 10 }}>
                  {message.text}
                </p>
              ) : null}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Задание</h2>
            </div>
            <div className="panel__body">
              <dl className="meta-list">
                <div>
                  <dt>Сервис</dt>
                  <dd>{meta.short}</dd>
                </div>
                <div>
                  <dt>Категория</dt>
                  <dd>{challenge.category}</dd>
                </div>
                <div>
                  <dt>Трек</dt>
                  <dd>{track ? track.title : "—"}</dd>
                </div>
                <div>
                  <dt>Подсказок открыто</dt>
                  <dd>{challenge.hints_used}</dd>
                </div>
                <div>
                  <dt>Награда</dt>
                  <dd>{pointsFor(challenge)} XP</dd>
                </div>
              </dl>
            </div>
          </section>

          {next ? (
            <section className="panel">
              <div className="panel__head">
                <h2>{sameTrack ? "Дальше в треке" : "Следующее задание"}</h2>
              </div>
              <div className="panel__body stack">
                <p>{next.title}</p>
                <Link className="btn btn--ghost btn--sm" to={"/challenge/" + next.slug}>
                  Перейти к заданию
                </Link>
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      <HintModal
        open={helpOpen}
        slug={slug}
        category={challenge.category}
        onHint={recordHint}
        onClose={() => setParams({}, { replace: true })}
      />
    </div>
  );
}
