import { Link } from "react-router-dom";
import Icon from "./Icon";

export default function Showcase() {
  return (
    <section className="showcase" aria-label="Обучение">
      <img className="showcase__art" src="/academy-store.svg" alt="" width="568" height="334" />
      <div className="showcase__copy">
        <span className="academy-name"><Icon name="academy" size={20} /> Учебный магазин</span>
        <h2>MarketVault <span>Academy</span></h2>
        <p>Практика по веб-безопасности · 32&nbsp;задания · 5&nbsp;треков</p>
        <Link className="btn" to="/challenges">
          Открыть задания <Icon name="arrow" size={18} />
        </Link>
      </div>
    </section>
  );
}
