import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { nextLesson } from "../study";
import { readDefensiveProgress } from "../defensive-progress.mjs";
import { request } from "../api";
import Icon from "../components/Icon";
import Stars from "../components/Stars";
import { pointsFor, DIFFICULTY_LABELS } from "../game";
import { serviceMeta, trackProgress } from "../guidance";
import { TRACKS } from "../learn";

export default function PathPage() {
  const { openInstructor } = useOutletContext();
  const [challenges, setChallenges] = useState(null);
  const [error, setError] = useState("");

  useEffect(function () {
    let active = true;
    request("/api/academy/challenges")
      .then(function (data) {
        if (active) setChallenges(data.challenges);
      })
      .catch(function (err) {
        if (active) setError(err.message);
      });
    return function () {
      active = false;
    };
  }, []);

  if (error) return <p className="alert alert--error" role="alert">{error}</p>;
  if (!challenges) return <div className="loading-screen">Загружаем учебный план…</div>;
  const next = nextLesson(challenges);
  const solved = challenges.filter(item => item.is_solved).length;
  const completed = challenges.length > 0 && solved === challenges.length;
  const situations = readDefensiveProgress();
  const courseTotal = challenges.length + situations.total;
  const courseSolved = solved + situations.solved;

  return (
    <div className="page">
      <header className="hero">
        <div className="hero__text">
          <p className="eyebrow">MarketVault Academy</p>
          <h1>Учебный план</h1>
          <p><strong>{courseTotal} заданий с разбором</strong></p>
          <p className="meta-text">
            Решено всего: {courseSolved}/{courseTotal} · Задачи по стенду: {solved}/{challenges.length} · Разбор ситуаций: {situations.solved}/{situations.total}.
          </p>
          <p>{next ? "Следующий шаг · " + next.title : completed ? "Все треки пройдены" : "Заданий пока нет"}</p>
          <div className="actions study-actions">
            {next && <Link className="btn" to={"/challenge/" + next.slug}>
              {solved ? "Продолжить" : "Начать обучение"} <Icon name="arrow" />
            </Link>}
            <button type="button" className="btn btn--ghost" onClick={openInstructor}><Icon name="academy" /> Инструктор</button>
            <Link to="/challenges/lessons" reloadDocument className="btn btn--ghost"><Icon name="book" /> Разбор ситуаций</Link>
          </div>
        </div>
        <div className="path-summary">
          <strong>{solved} из {challenges.length}</strong>
          <span>задач по стенду решено</span>
          <progress value={solved} max={challenges.length || 1} aria-label="Решено задач по стенду" />
          <small>Прогресс привязан к этому браузеру и сохраняется при смене аккаунта.</small>
        </div>
      </header>

      {TRACKS.map(function (track, trackIndex) {
        const info = trackProgress(track, challenges);
        const percent = info.total ? (info.solved / info.total) * 100 : 0;
        const items = track.slugs
          .map(function (slug) {
            return challenges.find(function (item) { return item.slug === slug; });
          })
          .filter(Boolean);
        const xp = items.reduce(function (sum, item) { return sum + pointsFor(item); }, 0);

        return (
          <section className="path-track" id={track.id} key={track.id}>
            <header className="path-track__head">
              <span className="section__mark">0{trackIndex + 1}</span>
              <h2>{track.title}</h2>
              <span className="chip chip--brand">{DIFFICULTY_LABELS[track.level]}</span>
              <span className="chip">{xp} XP</span>
              <span className="panel__meta" style={{ marginLeft: "auto", color: "var(--muted)", fontSize: 12.5 }}>
                {info.solved} из {info.total}
              </span>
              <Link className="btn btn--ghost btn--sm" to={"/track/" + track.id}>
                Открыть трек
              </Link>
              <span className="progress progress--sm" style={{ flexBasis: "100%" }}>
                <span
                  className={info.solved === info.total && info.total > 0 ? "progress__fill progress__fill--done" : "progress__fill"}
                  style={{ display: "block", width: percent + "%" }}
                />
              </span>
              <p className="path-track__goal">{track.goal}</p>
            </header>

            <ol className="path-steps">
              {items.map(function (item, index) {
                const meta = serviceMeta(item.service);
                return (
                  <li key={item.slug}>
                    <Link className={item.is_solved ? "path-step is-solved" : item === next ? "path-step is-current" : "path-step"} to={"/challenge/" + item.slug}>
                      <span className="path-step__num">
                        {item.is_solved ? <Icon name="check" size={14} /> : index + 1}
                      </span>
                      <span className="path-step__body">
                        <span className="path-step__title">{item.title}</span>
                        <span className="path-step__meta">
                          {meta.short} · {item.category} · {pointsFor(item)} XP
                          {item === next && " · следующий шаг"}
                          {item.hints_used ? " · подсказки: " + item.hints_used : ""}
                        </span>
                      </span>
                      <Stars difficulty={item.difficulty} />
                      <Icon name="chevron" size={16} />
                    </Link>
                  </li>
                );
              })}
              {!items.length ? (
                <li className="path-step">
                  <span className="path-step__body">
                    <span className="path-step__meta">В этом треке пока нет заданий.</span>
                  </span>
                </li>
              ) : null}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
