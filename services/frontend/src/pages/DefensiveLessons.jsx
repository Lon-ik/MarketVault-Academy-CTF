import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { EXERCISES, LESSONS_PATH, TOPICS, formatLessonMarks, readLessonMarks, topicFor } from "../defensive-lessons.mjs";
import "../styles/defensive-lessons.css";

const reviewFields = [
  ["receiver", "Кто принимает данные"],
  ["boundary", "Что должно быть разделено"],
  ["signal", "Признак при ревью"],
  ["repair", "Исправление"],
  ["verify", "Что должно работать после исправления"],
];
const exerciseUrl = (exercise) => LESSONS_PATH + "?lesson=" + exercise.id;

function savedMarks() {
  try { return readLessonMarks(document.cookie); } catch { return []; }
}

function ReviewGrid({ topic }) {
  return (
    <dl className="dl-review">
      {reviewFields.map(([key, label]) => (
        <div key={key}><dt>{label}</dt><dd>{topic[key]}</dd></div>
      ))}
    </dl>
  );
}

function Evidence({ exercise }) {
  return (
    <table className="dl-evidence">
      <caption>Исходные данные</caption>
      <thead><tr>{exercise.columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>
        {exercise.rows.map((row, rowIndex) => (
          <tr key={exercise.id + "-" + rowIndex}>
            <th scope="row">{row[0]}</th>
            {row.slice(1).map((text,index) => <td key={index}>{text}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Exercise({ exercise, done, mark, next, go }) {
  const [picked, setPicked] = useState(null);
  const [checked, setChecked] = useState(null);
  const [needsPick, setNeedsPick] = useState(false);
  const firstOption = useRef(null);
  const feedback = useRef(null);
  const correct = checked?.index === exercise.answer;

  useEffect(() => {
    if (checked) feedback.current?.focus();
  }, [checked]);

  function submit(event) {
    event.preventDefault();
    if (picked == null) {
      setNeedsPick(true);
      firstOption.current?.focus();
      return;
    }
    setChecked({ index: picked });
    if (picked === exercise.answer) mark(exercise.id);
  }

  function retry() {
    setChecked(null);
    setPicked(null);
    setNeedsPick(false);
    firstOption.current?.focus();
  }

  return (
    <section className="dl-case" aria-label="Пример из магазина и самопроверка">
      <div className="dl-case-header">
        <p className="dl-label">Пример из магазина</p>
        <p className="dl-goal"><strong>Цель:</strong> {exercise.goal}</p>
        <p>{exercise.scenario}</p>
      </div>
      <Evidence exercise={exercise} />
      <section className="dl-question" aria-labelledby="dl-case-heading">
        <p className="dl-label">Самостоятельная проверка</p>
        <form onSubmit={submit} noValidate>
          <fieldset aria-describedby={needsPick ? "dl-select-note" : undefined}>
            <legend id="dl-case-heading">{exercise.task}</legend>
            <div className="dl-choices">
              {exercise.options.map((option, index) => (
                <label key={option.label} className="dl-choice">
                  <input
                    ref={index === 0 ? firstOption : undefined}
                    type="radio"
                    name={"lesson-" + exercise.id}
                    checked={picked === index}
                    onChange={() => { setPicked(index); setNeedsPick(false); setChecked(null); }}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {needsPick && <p id="dl-select-note" className="dl-error" role="alert">Сначала выберите одно решение.</p>}
          <div className="dl-actions">
            <button type="submit" className="btn dl-primary">Проверить решение</button>
            <details className="dl-hint">
              <summary>Подсказка</summary><p>{exercise.hint}</p>
            </details>
          </div>
        </form>
        {checked && (
          <section className={"dl-feedback " + (correct ? "dl-correct" : "dl-incorrect")} aria-label="Разбор решения" tabIndex={-1} ref={feedback}>
            <h3>{correct ? "Верно" : "Не совсем"}</h3>
            <p>{exercise.options[checked.index].why}</p>
            {correct ? (
              <>
                <p className="dl-acceptance">{exercise.acceptance}</p>
                <details className="dl-alternatives">
                  <summary>Почему два других варианта не подходят</summary>
                  <ul>
                    {exercise.options.filter((_, index) => index !== exercise.answer).map(item => (
                      <li key={item.label}><strong>{item.label}</strong> {item.why}</li>
                    ))}
                  </ul>
                </details>
              </>
            ) : <button type="button" className="btn btn--ghost" onClick={retry}>Выбрать другой ответ</button>}
          </section>
        )}
        {done && (
          <div className="dl-next">
            {next
              ? <Link to={exerciseUrl(next)} onClick={go} className="btn dl-primary">Следующий урок: {next.title}</Link>
              : <Link to={exerciseUrl(EXERCISES[0])} onClick={go} className="btn btn--ghost">Вернуться к первому разбору</Link>}
          </div>
        )}
      </section>
    </section>
  );
}

export default function DefensiveLessonsPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const [done, setDone] = useState(savedMarks);
  const heading = useRef(null);
  const moveFocus = useRef(false);
  const target = EXERCISES.find(item => !done.includes(item.id));
  const [initialLesson] = useState(() => (target || EXERCISES[0]).id);
  const exercise = EXERCISES.find(item => item.id === params.get("lesson"))
    || EXERCISES.find(item => item.id === initialLesson) || EXERCISES[0];
  const topic = topicFor(exercise.topic);
  const position = EXERCISES.indexOf(exercise);
  const next = EXERCISES[position + 1] || EXERCISES.find(item => item.id !== exercise.id && !done.includes(item.id));
  const localFile = typeof window !== "undefined" && window.location.protocol === "file:";

  useEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false;
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    }
  }, [exercise.id, location.key]);

  function go(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    moveFocus.current = true;
  }

  function mark(id) {
    if (done.includes(id)) return;
    const updated = [...new Set([...savedMarks(), ...done, id])];
    setDone(updated);
    if (!localFile) {
      try { document.cookie = formatLessonMarks(updated, window.location.protocol === "https:"); }
      catch { /* The exercises still work when cookie storage is disabled. */ }
    }
  }

  return (
    <section className="dl page" aria-labelledby="dl-title">
      <header className="dl-header">
        <div>
          <p className="eyebrow">MarketVault Academy</p>
          <h1 id="dl-title">Разбор уязвимостей</h1>
          <p className="dl-lead">Увидьте, где в магазине нарушена граница доверия. Затем выберите исправление и проверьте, что обычный покупатель не пострадал.</p>
          <div className="dl-header-actions">
            <Link to={exerciseUrl(target || EXERCISES[0])} className="btn dl-primary" onClick={go}>
              {done.length === EXERCISES.length ? "Повторить разборы" : done.length ? "Продолжить" : "Начать с SQLi"}
            </Link>
            <Link to="/challenges" className="btn btn--ghost">К основным заданиям</Link>
          </div>
        </div>
        <aside className="dl-meter" aria-label="Ход самопроверки">
          <p><strong>{done.length} из {EXERCISES.length}</strong><span>проверок пройдено</span></p>
          <progress value={done.length} max={EXERCISES.length} aria-label="Пройдено проверок" />
          <small>{localFile ? "В файле отметки действуют до закрытия страницы." : "Отметки только в этом браузере."} На основной прогресс и XP не влияют.</small>
        </aside>
      </header>

      <p className="dl-flow">
        <span>Ориентир</span><b aria-hidden="true">→</b><span>Пример</span><b aria-hidden="true">→</b><span>Самопроверка</span><b aria-hidden="true">→</b><span>Разбор</span><b aria-hidden="true">→</b><span>Следующий урок</span>
      </p>

      <div className="dl-layout">
        <nav className="dl-index" aria-label="Темы защитных разборов">
          <h2>Пять тем</h2>
          <ul className="dl-topics">
            {TOPICS.map(group => {
              const members = EXERCISES.filter(item => item.topic === group.id);
              const choice = members.find(item => !done.includes(item.id)) || members[0];
              return (
                <li key={group.id}>
                  <Link to={exerciseUrl(choice)} onClick={go} aria-current={group.id === topic.id ? "true" : undefined} className="dl-topic">
                    <span><strong>{group.label}</strong><small>{group.boundaryLabel}</small></span>
                    <span className="dl-topic-count" aria-label={"Пройдено " + members.filter(item => done.includes(item.id)).length + " из " + members.length}>{members.filter(item => done.includes(item.id)).length}/{members.length}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="dl-content">
          <section className="dl-orientation" aria-labelledby="dl-topic-title">
            <p className="dl-label">Ориентир · {topic.label}</p>
            <h2 id="dl-topic-title" ref={heading} tabIndex={-1}>{exercise.title}</h2>
            <p className="dl-level"><span>{exercise.level}</span><span>{exercise.time} мин</span><span>Урок {position + 1} из {EXERCISES.length}</span>
              {done.includes(exercise.id) && <span className="dl-done">Пройдено</span>}
            </p>
            <p>{topic.orientation}</p>
            <details className="dl-details">
              <summary>Где искать ошибку и как проверить исправление</summary>
              <ReviewGrid topic={topic} />
            </details>
            {EXERCISES.filter(item => item.topic === topic.id).length > 1 && (
              <nav className="dl-in-topic" aria-label={"Уроки темы " + topic.label}>
                {EXERCISES.filter(item => item.topic === topic.id).map(item => (
                  <Link key={item.id} to={exerciseUrl(item)} onClick={go} aria-current={item.id === exercise.id ? "step" : undefined}>
                    {item.title}{done.includes(item.id) && <span className="visually-hidden">, пройдено</span>}
                  </Link>
                ))}
              </nav>
            )}
          </section>
          <Exercise key={exercise.id} exercise={exercise} done={done.includes(exercise.id)} mark={mark} next={next} go={go} />
          <details className="dl-compare">
            <summary>Сравнить пять тем</summary>
            <p>Один и тот же текст может проходить через разные компоненты. Смотрите, какую именно границу защищает исправление.</p>
            <div className="dl-compare-grid">
              {TOPICS.map(group => (
                <article key={group.id}>
                  <h3>{group.label}</h3>
                  <ReviewGrid topic={group} />
                </article>
              ))}
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}

