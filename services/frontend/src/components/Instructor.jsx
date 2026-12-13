import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { trackForSlug } from "../guidance";
import { TRACKS } from "../learn";
import { nextLesson, practice } from "../study";
import { primers } from "../primers";
import { examples } from "../examples";
import Dialog from "./Dialog";
import Icon from "./Icon";

export function SelfCheck({ track }) {
  const [answer, setAnswer] = useState(null);
  const quiz = practice[track?.id];
  if (!quiz) return null;
  const choice = quiz.choices[answer];
  return (
    <section className="self-check stack">
      <div>
        <p className="eyebrow">Самопроверка по треку</p>
        <h3>{quiz.question}</h3>
      </div>
      <div className="choices" role="group" aria-label="Варианты ответа">
        {quiz.choices.map(([text], index) => (
          <button key={text} type="button" aria-pressed={answer === index} onClick={() => setAnswer(index)}>
            <span>{index + 1}</span> {text}
          </button>
        ))}
      </div>
      {choice && (
        <p role="status" className={choice[2] ? "alert alert--success" : "callout"}>
          {choice[1]} {!choice[2] && "Попробуйте ещё раз."}
        </p>
      )}
    </section>
  );
}

function Walkthrough({ lesson, current, next, onClose }) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState(null);
  const content = useRef(null);
  const track = trackForSlug(lesson.slug);
  const topic = examples[lesson.slug];
  const primer = primers[lesson.slug];
  const steps = ["Смысл", "Пример", "Проверка"];
  const href = "/challenge/" + lesson.slug;
  const correct = answer === topic?.answer;

  function move(to) {
    setStep(to);
    content.current.closest("dialog").scrollTop = 0;
    content.current.focus({ preventScroll: true });
  }

  if (!topic || !primer) {
    return <div className="modal__body stack"><h2>{lesson.title}</h2><p>{lesson.description}</p>
      <Link to={href} onClick={onClose} className="btn">К заданию</Link></div>;
  }

  return (
    <div className="modal__body stack">
      <div>
        <p className="eyebrow">{track?.title} · {lesson.is_solved ? "Повторение" : "Шаг " + (step + 1) + " из 3"}</p>
        <h2>{lesson.title}</h2>
      </div>
      <div className="lesson-steps" role="group" aria-label="Шаги объяснения">
        {steps.map((label, index) => (
          <button type="button" key={label} aria-current={index === step ? "step" : undefined}
            onClick={() => move(index)}>{label}</button>
        ))}
      </div>
      <section ref={content} tabIndex={-1} aria-label={steps[step]} className="walkthrough stack">
        {step === 0 && <>
          <div className="lesson-text">
            <h3>{topic.term}</h3>
            <p>{topic.meaning}</p>
          </div>
          <div className="callout">
            <strong>Подумайте</strong>
            <p>{primer[0]}</p>
          </div>
          <p className="meta-text">Можно ошибаться. Эти три шага не расходуют подсказки и не влияют на баллы.</p>
        </>}
        {step === 1 && <>
          <div className="lesson-text">
            <h3><Icon name="store" /> Пример из магазина</h3>
            <p>{topic.situation}</p>
          </div>
          <div className="callout">
            <strong>Как это устроено</strong>
            <p>{primer[1]}</p>
          </div>
        </>}
        {step === 2 && <>
          <p className="meta-text">{topic.situation}</p>
          <h3>{topic.question}</h3>
          <div className="choices" role="group" aria-label="Ваш ответ">
            {[true, false].map(value => (
              <button type="button" key={String(value)} aria-pressed={answer === value}
                onClick={() => setAnswer(value)}>{value ? "Да" : "Нет"}</button>
            ))}
          </div>
          {answer !== null && <div role="status" className={correct ? "alert alert--success" : "callout"}>
            <strong>{correct ? "Верно" : "Разберём ответ"} · {topic.answer ? "да" : "нет"}</strong>
            <p>{topic.explanation}</p>
          </div>}
        </>}
      </section>
      <div className="walkthrough-actions">
        {step > 0 && <button className="btn btn--ghost" onClick={() => move(step - 1)} type="button">Назад</button>}
        {step < 2 ? (
          <button type="button" className="btn" onClick={() => move(step + 1)}>
            {step === 0 ? "Разобрать пример" : "Проверить себя"} <Icon name="arrow" size={18} />
          </button>
        ) : current ? (
          <button className="btn" type="button" onClick={onClose}>Вернуться к заданию</button>
        ) : <Link className="btn" to={href} onClick={onClose}>Открыть задание</Link>}
      </div>
      <div className="walkthrough-links">
        {!current && step < 2 && <Link to={href} onClick={onClose}>Открыть задание</Link>}
        {current && !lesson.is_solved && <Link to={href + "?help=1"} onClick={onClose}>Подсказки к заданию</Link>}
        {lesson.is_solved && next && <Link to={"/challenge/" + next.slug} onClick={onClose}>Следующее задание</Link>}
        <Link to="/path" onClick={onClose}>Учебный план</Link>
      </div>
    </div>
  );
}

export default function Instructor({ challenges, onClose, failed }) {
  const { pathname } = useLocation();
  const current = challenges?.find(item => pathname === "/challenge/" + item.slug);
  const activeTrack = TRACKS.find(track => pathname === "/track/" + track.id);
  const candidates = activeTrack ? challenges?.filter(item => activeTrack.slugs.includes(item.slug)) : challenges;
  const lesson = current || nextLesson(candidates || []) || nextLesson(challenges || []);
  const next = nextLesson(challenges || [], lesson?.slug);
  return (
    <Dialog className="modal instructor" label="Инструктор" onClose={onClose}>
      <div className="modal__head">
        <Icon name="academy" size={23} />
        <h2>Инструктор</h2>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Закрыть">
          <Icon name="close" size={20} />
        </button>
      </div>
      {lesson ? (
        <Walkthrough key={lesson.slug} lesson={lesson} current={current} next={next} onClose={onClose} />
      ) : (
        <div className="modal__body stack">
          <p role="status">{failed ? "Задания временно недоступны. Обновите страницу через минуту."
            : !challenges ? "Загружаем задание…"
            : challenges.length ? "Все задания решены. Выберите тему для повторения."
            : "Пока нет доступных заданий."}</p>
          <Link className="btn btn--ghost" to="/path" onClick={onClose}>Учебный план</Link>
        </div>
      )}
    </Dialog>
  );
}
