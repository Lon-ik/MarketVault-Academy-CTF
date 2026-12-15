import { Link } from "react-router-dom";
import warehouseDay from "../assets/storefront-warehouse-day.webp";
import warehouseNight from "../assets/storefront-warehouse-night.webp";
import Icon from "./Icon";

export default function Showcase() {
  return (
    <section className="sf-hero" aria-labelledby="sf-hero-title">
      <div className="sf-hero__art" aria-hidden="true">
        <img className="sf-hero__day" src={warehouseDay} alt="" width="1088" height="616" decoding="async" />
        <img className="sf-hero__night" src={warehouseNight} alt="" width="1088" height="616" decoding="async" />
      </div>
      <div className="sf-hero__copy">
        <p className="sf-kicker">Учебный симулятор</p>
        <h1 id="sf-hero-title">Магазин<br />электроники</h1>
        <p className="sf-hero__lede">Выбери технику и оформи учебный заказ. Реальные деньги не списываются.</p>
        <div className="sf-actions">
          <Link className="btn sf-jump" to="/#catalog">Смотреть каталог <Icon name="arrow" size={16} /></Link>
          <Link className="sf-practice" to="/challenges">Практикум</Link>
        </div>
      </div>
      <span className="sf-caption" aria-hidden="true"><span>/ 01</span> Склад Академии</span>
    </section>
  );
}
