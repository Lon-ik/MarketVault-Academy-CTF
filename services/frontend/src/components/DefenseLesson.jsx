import { useId } from "react";
import { Link } from "react-router-dom";
import records from "../data/defensive-lessons.json";
import "../styles/defense-lesson.css";

const lessons = new Map(Object.entries(records));
const theoryPath = "/challenges/lessons";
const theoryLessons = new Map([
  ["sqli-auth-bypass", "sqli-name"],
  ["dom-xss", "xss-text"],
  ["postmessage-xss", "xss-source"],
  ["graphql-idor", "graphql-field"],
  ["graphql-batching-dos", "graphql-cost"],
  ["inventory-idor", "access-return"],
  ["session-fixation", "session-change"],
  ["csrf-profile-change", "csrf-intent"],
]);

const sections = [
  ["context", "Ситуация"],
  ["goal", "Цель защиты"],
  ["criterion", "Критерий готовности"],
  ["defense", "Как устроена защита"],
];

export default function DefenseLesson({ slug }) {
  const titleId = useId();
  const lesson = lessons.get(slug);
  if (!lesson) return null;

  const theoryLesson = theoryLessons.get(slug);
  const theory = theoryLesson ? theoryPath + "?lesson=" + theoryLesson : theoryPath;
  return (
    <section className="defense-lesson panel" aria-labelledby={titleId} data-lesson-slug={slug}>
      <header className="defense-lesson__head">
        <h2 id={titleId}>Защитный разбор</h2>
        <Link className="btn btn--ghost defense-lesson__theory" to={theory} reloadDocument>
          {theoryLesson ? "Теория по теме" : "Раздел теории"}
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </Link>
      </header>
      <dl className="defense-lesson__fields">
        {sections.map(([key, label]) => (
          <div className="defense-lesson__field" key={key}>
            <dt>{label}</dt>
            <dd>{lesson[key]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
