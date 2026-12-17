import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { request } from "../api";
import { addToCart, checkoutCart, loadCart, removeFromCart, setQuantity } from "../cart";
import Icon from "../components/Icon";
import { formatPrice, onImageError, stockLabel } from "../shop";

export default function CheckoutPage() {
  const [cart, setCart] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [updating, setUpdating] = useState(false);
  const [loading, setLoading] = useState(true);

  function refresh() {
    return Promise.all([
      loadCart().then(setCart).catch(() => setError("Не удалось загрузить корзину.")),
      request("/api/wallet").then(function (data) { setWallet(data.balance); }).catch(() => setError("Не удалось загрузить баланс.")),
    ]);
  }

  useEffect(function () {
    refresh().finally(() => setLoading(false));
    request("/api/products")
      .then(function (data) { setCatalog(data.products); })
      .catch(() => setError("Не удалось загрузить товары."));
  }, []);

  const matches = useMemo(
    function () {
      const needle = pickerQuery.trim().toLowerCase();
      const list = needle
        ? catalog.filter(function (item) {
            return (item.title + " " + item.category).toLowerCase().indexOf(needle) !== -1;
          })
        : catalog;
      return list;
    },
    [catalog, pickerQuery]
  );

  async function updateCart(operation) {
    if (busy || updating) return;
    setError("");
    setUpdating(true);
    try {
      setCart(await operation());
      setConfirmed(false);
      setNotice(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  async function confirmOrder() {
    setError("");
    setUpdating(true);
    try {
      const framed = window.self !== window.top;
      const data = await request("/api/checkout/confirm", {
        method: "POST",
        body: JSON.stringify({ framed: framed }),
      });
      setConfirmed(true);
      setNotice({ type: "success", text: "Заказ подтверждён. Остался последний шаг — оплата." });
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setUpdating(false);
    }
  }

  async function pay() {
    setBusy(true);
    setError("");
    setNotice(null);
    try {
      const data = await checkoutCart();
      setNotice({
        type: "success",
        text: "Заказ №" + data.orderId + " оплачен. Списано " + formatPrice(data.total) +
          ", остаток на кошельке " + formatPrice(data.balance) + ".",
      });
      setConfirmed(false);
      setCart(null);
      await refresh();
    } catch (err) {
      if (err.message === "insufficient funds") {
        setError("Не хватает денег на кошельке. Пополните баланс промокодом в профиле.");
      } else if (err.message === "out of stock") {
        setError("Товар закончился на складе.");
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const items = cart ? cart.items : [];
  const total = cart ? cart.total : 0;
  const enough = wallet !== null && wallet >= total;
  const blocked = busy || updating || loading;
  const unavailable = items.some(item => item.quantity > item.stock);
  if (loading) return <div className="loading-screen" role="status">Загружаем корзину…</div>;

  return (
    <div className="page checkout-page">
      <header className="page-head">
        <div className="page-head__text">
          <p className="eyebrow">MarketVault Academy</p>
          <h1>Корзина и оплата</h1>
          <p className="page-sub">Проверьте товары перед оформлением учебного заказа.</p>
        </div>
        <button className="btn btn--ghost" type="button" aria-expanded={pickerOpen} aria-controls={pickerOpen ? "checkout-catalog-picker" : undefined} onClick={function () { setPickerOpen(!pickerOpen); }}>
          <Icon name="cart" size={16} />
          {pickerOpen ? "Скрыть каталог" : "Добавить товар"}
        </button>
      </header>

      {notice ? <p className={"alert alert--" + notice.type} role="status">{notice.text}</p> : null}
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}

      {pickerOpen ? (
        <section className="panel" id="checkout-catalog-picker">
          <div className="panel__head">
            <h2>Добавить товар</h2>
            <span className="panel__meta">из каталога</span>
          </div>
          <div className="panel__body stack">
            <label className="field">
              <span className="visually-hidden">Поиск товара</span>
              <input
                type="search"
                value={pickerQuery}
                onChange={function (event) { setPickerQuery(event.target.value); }}
                placeholder="Название или категория"
                autoFocus
              />
            </label>
            <ul className="picker-list">
              {matches.map(function (item) {
                const stock = stockLabel(item.stock);
                return (
                  <li className="picker-item" key={item.id}>
                    <img src={item.image_url} alt="" onError={onImageError} />
                    <span className="picker-item__body">
                      <strong>{item.title}</strong>
                      <span className="meta-text">
                        {item.category} · {formatPrice(item.price)} · {stock.text}
                      </span>
                    </span>
                    <button
                      className="btn btn--sm"
                      type="button"
                      onClick={() => updateCart(() => addToCart(item.id, 1))}
                      disabled={blocked || item.stock <= (items.find(row => row.productId === item.id)?.quantity || 0)}
                    >
                      Добавить
                    </button>
                  </li>
                );
              })}
              {!matches.length ? <li className="drawer__empty">Ничего не нашлось.</li> : null}
            </ul>
          </div>
        </section>
      ) : null}

      {items.length ? (
        <div className="cart-layout checkout-grid">
          <section className="panel checkout-products" aria-labelledby="checkout-products-title" aria-busy={updating}>
            <div className="panel__head">
              <h2 id="checkout-products-title">Товары в заказе</h2>
              <span className="panel__meta" aria-live="polite" aria-atomic="true">{cart.count} шт.</span>
            </div>
            <ul className="panel__body checkout-rows">
              {items.map(function (item) {
                return (
                  <li className="cart-item checkout-row" key={item.productId}>
                    <img src={item.image_url} alt="" onError={onImageError} />
                    <div className="checkout-row__description">
                      <Link className="cart-item__title" to={"/product/" + item.productId}>{item.title}</Link>
                      <p className="meta-text">{item.category} · {formatPrice(item.price)} за штуку</p>
                      {item.quantity > item.stock ? (
                        <p className="meta-text" style={{ color: "var(--amber)" }}>На складе только {item.stock} шт.</p>
                      ) : null}
                    </div>
                    <div className="cart-item__side checkout-row__actions">
                      <div className="qty checkout-quantity" role="group" aria-label={"Количество: " + item.title}>
                        <button type="button" disabled={blocked || item.quantity <= 1} onClick={() => updateCart(() => setQuantity(item.productId, item.quantity - 1))} aria-label={"Уменьшить количество: " + item.title}>−</button>
                        <span aria-live="polite" aria-atomic="true">{item.quantity}</span>
                        <button type="button" disabled={blocked || item.quantity >= Math.min(99, item.stock)} onClick={() => updateCart(() => setQuantity(item.productId, item.quantity + 1))} aria-label={"Увеличить количество: " + item.title}>+</button>
                      </div>
                      <span className="price checkout-row__price">{formatPrice(item.sum)}</span>
                      <button className="checkout-remove" type="button" disabled={blocked} aria-label={"Удалить: " + item.title} onClick={() => updateCart(() => removeFromCart(item.productId))}>
                        Удалить
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <aside className="panel cart-summary checkout-order" aria-labelledby="checkout-order-title">
            <div className="panel__head"><h2 id="checkout-order-title">Ваш заказ</h2></div>
            <div className="panel__body stack">
              <dl className="meta-list checkout-totals">
                <div><dt>Позиций</dt><dd>{items.length}</dd></div>
                <div><dt>Товаров</dt><dd>{cart.count}</dd></div>
                <div>
                  <dt>Учебный кошелёк</dt>
                  <dd style={{ color: enough ? "var(--green)" : "var(--red)" }}>
                    {wallet === null ? "—" : formatPrice(wallet)}
                  </dd>
                </div>
                <div className="checkout-totals__sum" aria-live="polite" aria-atomic="true">
                  <dt>Итого</dt><dd>{formatPrice(total)}</dd>
                </div>
              </dl>
              <button className={"btn btn--block" + (confirmed ? " btn--ghost" : "")} type="button" onClick={confirmOrder} disabled={blocked || confirmed || unavailable}>
                {confirmed ? "Заказ подтверждён" : "Подтвердить заказ"}
              </button>
              <button className={"btn btn--block" + (confirmed ? "" : " btn--ghost")} type="button" onClick={pay} disabled={blocked || !confirmed || !enough || unavailable}>
                {busy ? "Оплачиваю…" : "Оплатить с кошелька"}
              </button>
              <p className="checkout-order__note">Это учебный заказ. Реальные деньги не списываются.</p>
              {!enough && wallet !== null ? (
                <p className="meta-text" style={{ color: "var(--amber)" }}>
                  Не хватает {formatPrice(total - wallet)}. Промокоды активируются в профиле.
                </p>
              ) : null}
            </div>
          </aside>
        </div>
      ) : (
        <section className="panel checkout-empty" aria-labelledby="checkout-empty-title">
          <div className="panel__body stack">
            <div className="checkout-empty__icon"><Icon name="cart" size={28} /></div>
            <h2 id="checkout-empty-title">{cart ? "Корзина пуста" : "Корзина недоступна"}</h2>
            <p>{cart ? "Выберите товар в каталоге, чтобы оформить учебный заказ." : "Обновите страницу или вернитесь к каталогу."}</p>
            <div className="actions">
              <Link className="btn" to="/">В каталог</Link>
              <button className="btn btn--ghost" type="button" aria-expanded={pickerOpen} aria-controls={pickerOpen ? "checkout-catalog-picker" : undefined} onClick={() => setPickerOpen(true)}>Добавить товар</button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
