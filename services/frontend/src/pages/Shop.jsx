import { useEffect, useState } from "react";
import { Link, useLocation, useOutletContext, useSearchParams } from "react-router-dom";
import { request } from "../api";
import Icon from "../components/Icon";
import ProductCard from "../components/ProductCard";
import Showcase from "../components/Showcase";

const views = [
  { id: "showcase", name: "Витрина", icon: "showcase" },
  { id: "grid", name: "Плитка", icon: "dashboard" },
  { id: "list", name: "Список", icon: "list" },
];

function storedView() {
  try {
    const saved = localStorage.getItem("mv_catalog_view");
    if (views.some(view => view.id === saved)) return saved;
  } catch { /* Default view */ }
  return "showcase";
}

function StorefrontFrame({ header, showBanner = false }) {
  return (
    <div className={showBanner ? "sf-frame" : "sf-frame sf-frame--compact"}>
      <div className="sf-stage">
        {header}
        {showBanner && <Showcase />}
      </div>
    </div>
  );
}

export default function ShopPage() {
  const { favorites, storefrontHeader } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [view, setView] = useState(storedView);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [catalog, setCatalog] = useState(null);
  const [shops, setShops] = useState([]);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const category = params.get("category") || "";
  const shop = params.get("shop") || "";
  const query = params.get("q")?.trim() || "";
  const sort = params.get("sort") || "";
  const saved = params.has("saved");
  const inStock = params.has("stock");
  const activeFilters = [category, shop, sort, inStock].filter(Boolean).length;

  useEffect(() => {
    let active = true;
    setError("");
    request("/api/products").then(data => {
      if (active) setCatalog(data);
    }).catch(err => {
      if (active) setError(err.message);
    });
    request("/api/shops").then(data => {
      if (active) setShops(data.shops);
    }).catch(() => { /* Filtering still works with product.shop. */ });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (catalog && location.hash === "#catalog") document.getElementById("catalog")?.scrollIntoView();
  }, [location.key, catalog]);

  function filter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  function changeView(next) {
    setView(next);
    try { localStorage.setItem("mv_catalog_view", next); } catch { /* Session only */ }
  }

  if (error || !catalog) return (
    <div className="sf-page">
      <StorefrontFrame header={storefrontHeader} />
      {error ? (
        <div className="empty stack">
          <h1>Не удалось загрузить каталог</h1>
          <p role="alert">{error}</p>
          <button type="button" className="btn" onClick={() => setAttempt(attempt + 1)}>Повторить</button>
        </div>
      ) : <div className="loading-screen" role="status">Загружаем каталог…</div>}
    </div>
  );

  const { products, categories } = catalog;
  const sellers = shops.length ? shops : Array.from(new Map(
    products.filter(item => item.shop).map(item => [item.shop.id, item.shop])
  ).values());
  const selectedShop = sellers.find(item => String(item.id) === shop);
  const needle = query.toLowerCase();
  const filtered = products.filter(item => {
    if (category && item.category !== category) return false;
    if (shop && String(item.shop?.id) !== shop) return false;
    if (saved && !favorites.includes(item.id)) return false;
    if (inStock && item.stock <= 0) return false;
    return [item.title, item.category, item.description, item.shop?.title, item.seller]
      .join(" ").toLowerCase().includes(needle);
  });

  if (sort === "low") filtered.sort((a, b) => a.price - b.price);
  if (sort === "high") filtered.sort((a, b) => b.price - a.price);
  if (sort === "name") filtered.sort((a, b) => a.title.localeCompare(b.title, "ru"));

  const showBanner = view === "showcase" && !saved && !category && !query && !shop && !inStock && !sort;
  const title = saved ? "Избранное" : query ? "Результаты поиска" : category || "Каталог";
  const Heading = showBanner ? "h2" : "h1";
  const categoryNav = (
    <nav className="categories sf-categories" aria-label="Категории товаров">
      {["", ...categories].map(item => (
        <button type="button" key={item} aria-pressed={category === item}
          onClick={() => filter("category", item)}>{item || "Все товары"}</button>
      ))}
    </nav>
  );

  return (
    <div className="sf-page">
      <StorefrontFrame header={storefrontHeader} showBanner={showBanner} />
      <div className={"catalog sf-catalog catalog--" + view}>
      {view === "grid" && categoryNav}
      <section id="catalog" className="catalog__body" aria-labelledby="sf-catalog-heading">
        <header className="catalog-head">
          <Heading id="sf-catalog-heading">{title} <span>{filtered.length}</span></Heading>
          <div id="sf-catalog-filters" className={filtersOpen ? "filters-shop sf-filters-open" : "filters-shop"}>
            <label className="select-box category-select">
              <Icon name="dashboard" />
              <select aria-label="Категория" value={category} onChange={event => filter("category", event.target.value)}>
                <option value="">Все категории</option>
                {categories.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="select-box">
              <Icon name="store" />
              <select aria-label="Магазин" value={shop} onChange={event => filter("shop", event.target.value)}>
                <option value="">Все магазины</option>
                {sellers.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <label className="select-box">
              <Icon name="sort" />
              <select aria-label="Сортировка" value={sort} onChange={event => filter("sort", event.target.value)}>
                <option value="">По умолчанию</option>
                <option value="low">Сначала дешевле</option>
                <option value="high">Сначала дороже</option>
                <option value="name">По названию</option>
              </select>
            </label>
            <label className="stock-filter">
              <input type="checkbox" checked={inStock} onChange={event => filter("stock", event.target.checked ? "1" : "")} />
              В наличии
            </label>
            {(category || shop || query || sort || inStock) && (
              <button type="button" className="reset-filter" onClick={() => setParams(saved ? { saved: "1" } : {})}>
                Сбросить <Icon name="close" size={15} />
              </button>
            )}
          </div>
          <div className="sf-view-controls">
            <button type="button" className="sf-filter-toggle" aria-expanded={filtersOpen}
              aria-controls="sf-catalog-filters" onClick={() => setFiltersOpen(open => !open)}>
              Фильтры
              {activeFilters > 0 && <span className="sf-filter-count" aria-label={"Активных фильтров: " + activeFilters}>{activeFilters}</span>}
            </button>
            <div className="view-switch" role="group" aria-label="Вид каталога">
              {views.map(item => (
                <button type="button" className="icon-btn" key={item.id} aria-label={item.name} title={item.name}
                  aria-pressed={view === item.id} onClick={() => changeView(item.id)}>
                  <Icon name={item.icon} size={18} />
                </button>
              ))}
            </div>
          </div>
        </header>
        {view !== "grid" && categoryNav}
        {selectedShop && (
          <div className="seller-info">
            <strong>{selectedShop.title}</strong>
            {selectedShop.owner && <span>@{selectedShop.owner}</span>}
            {selectedShop.description}
          </div>
        )}
        {filtered.length ? (
          <div className="product-grid">
            {filtered.map(item => <ProductCard key={item.id} product={item} detailed={view === "list"} />)}
          </div>
        ) : (
          <div className="empty stack">
            <h2>{saved && !favorites.length ? "В избранном пока пусто" : "Товары не найдены"}</h2>
            <p>{saved && !favorites.length ? "Нажмите на сердце рядом с понравившимся товаром." : "Попробуйте другой запрос или сбросьте фильтры."}</p>
            <Link to="/" className="btn">Все товары</Link>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
