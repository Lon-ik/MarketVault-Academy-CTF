import { useMemo, useState } from "react";
import Dialog from "./Dialog";
import { Link } from "react-router-dom";
import { pointsFor, completedTracks, scoreFor } from "../game";
import { serviceMeta } from "../guidance";
import { TRACKS } from "../learn";
import Icon from "./Icon";
import Stars from "./Stars";

export default function ChallengesDrawer({ onClose, challenges, progress }) {
  const [query, setQuery] = useState("");

  const solved = progress ? progress.solved : 0;
  const total = progress ? progress.total : challenges.length;
  const percent = total ? (solved / total) * 100 : 0;
  const score = useMemo(function () { return scoreFor(challenges); }, [challenges]);

  const filtered = useMemo(
    function () {
      const needle = query.trim().toLowerCase();
      if (!needle) return challenges;
      return challenges.filter(function (item) {
        return (item.title + " " + item.category).toLowerCase().indexOf(needle) !== -1;
      });
    },
    [challenges, query]
  );

  return (
      <Dialog className="drawer" label="Прогресс и задания" onClose={onClose}>
        <header className="drawer__head">
          <div>
            <p className="eyebrow">MarketVault Academy</p>
            <h2>Прогресс и задания</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Закрыть">
            <Icon name="close" size={16} />
          </button>
        </header>

        <div className="drawer__body">
          {!progress ? <p role="status">Загружаем прогресс…</p> : progress.error ? (
            <p role="alert">Прогресс временно недоступен. Обновите страницу через минуту.</p>
          ) : <section className="drawer__progress">
            <div className="agent-card__row">
              <span>Решено</span>
              <span>{solved} из {total}</span>
            </div>
            <div className="progress" style={{ margin: "8px 0 10px" }}>
              <div className="progress__fill" style={{ width: percent + "%" }} />
            </div>
            <div className="drawer__stats">
              <div><span>Треки</span><strong>{completedTracks(challenges)} из {TRACKS.length}</strong></div>
              <div><span>Очки</span><strong>{score}</strong></div>
              <div><span>Осталось</span><strong>{total - solved}</strong></div>
            </div>
          </section>}

          <nav className="drawer__links">
            <Link className="btn btn--ghost btn--sm" to="/challenges" onClick={onClose}>Все задания</Link>
            <Link className="btn btn--ghost btn--sm" to="/path" onClick={onClose}>Учебный план</Link>
            <Link className="btn btn--ghost btn--sm" to="/search" onClick={onClose}>Поиск</Link>
          </nav>

          <label className="field">
            <span className="visually-hidden">Поиск задания</span>
            <input
              type="search"
              value={query}
              onChange={function (event) { setQuery(event.target.value); }}
              placeholder="Поиск задания"
            />
          </label>

          <ul className="drawer__list">
            {filtered.map(function (item) {
              return (
                <li key={item.slug}>
                  <Link
                    className={item.is_solved ? "drawer-item is-solved" : "drawer-item"}
                    to={"/challenge/" + item.slug}
                    onClick={onClose}
                  >
                    <span className="drawer-item__mark">
                      <Icon name={item.is_solved ? "check" : "target"} size={14} />
                    </span>
                    <span className="drawer-item__body">
                      <span className="drawer-item__title">{item.title}</span>
                      <span className="drawer-item__meta">
                        {serviceMeta(item.service).short} · {item.category} · {pointsFor(item)} XP
                      </span>
                    </span>
                    <Stars difficulty={item.difficulty} />
                  </Link>
                </li>
              );
            })}
            {!filtered.length ? (
              <li className="drawer__empty">Ничего не нашлось.</li>
            ) : null}
          </ul>
        </div>
      </Dialog>
  );
}
