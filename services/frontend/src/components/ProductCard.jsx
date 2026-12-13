import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { addToCart } from "../cart";
import { formatPrice, onImageError, stockLabel } from "../shop";
import Icon from "./Icon";

export function FavoriteButton({ product }) {
  const { favorites, toggleFavorite } = useOutletContext();
  const saved = favorites.includes(product.id);
  return (
    <button className="favorite-btn icon-btn" type="button" aria-pressed={saved}
      aria-label={(saved ? "Убрать из избранного " : "В избранное ") + product.title}
      onClick={() => toggleFavorite(product.id)}>
      <Icon name="heart" size={20} />
    </button>
  );
}

export default function ProductCard({ product, detailed }) {
  const { cart } = useOutletContext();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const stock = stockLabel(product.stock);
  const inCart = cart?.items.some(item => item.productId === product.id);
  const path = "/product/" + product.id;

  async function add() {
    setError("");
    setBusy(true);
    try {
      await addToCart(product.id, 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="product-card">
      <Link to={path} className="product-card__media" tabIndex={-1} aria-hidden="true">
        <img src={product.image_url} alt="" onError={onImageError} loading="lazy" />
      </Link>
      <FavoriteButton product={product} />
      <div className="product-card__body">
        <h3><Link to={path}>{product.title}</Link></h3>
        <div className="product-card__meta">
          {product.shop && <span>{product.shop.title}</span>}
          <span className={"stock-badge stock-badge--" + stock.tone}>{stock.text}</span>
        </div>
        {detailed && (
          <>
            <p className="product-card__desc">{product.description}</p>
            <div className="tag-row">
              {Object.entries(product.specs || {}).slice(0, 3).map(([name, value]) => (
                <span key={name} className="chip">{name} · {String(value)}</span>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="product-card__foot">
        <strong className="price">{formatPrice(product.price)}</strong>
        {inCart ? (
          <Link className="btn btn--ghost" to="/checkout"><Icon name="check" /> В корзине</Link>
        ) : (
          <button type="button" className="btn" disabled={busy || product.stock <= 0} onClick={add}>
            <Icon name="cart" size={18} />
            {busy ? "Добавляем…" : product.stock > 0 ? "В корзину" : "Нет в наличии"}
          </button>
        )}
      </div>
      {error && <p role="alert" className="alert alert--error">{error}</p>}
    </article>
  );
}
