import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { request } from "../api";
import { useAuth } from "../auth";
import { countItems, loadCart, onCartChange } from "../cart";
import { scoreFor } from "../game";
import { DEFENSIVE_PROGRESS_EVENT, readDefensiveProgress } from "../defensive-progress.mjs";
import Brand, { ThemeButton } from "./Brand";
import ChallengesDrawer from "./ChallengesDrawer";
import Dialog from "./Dialog";
import Icon from "./Icon";
import Instructor from "./Instructor";
import "../styles/storefront.css";

const links = [
  { to: "/challenges", label: "Задания", icon: "flag" },
  { to: "/path", label: "Учебный план", icon: "path" },
  { to: "/search", label: "Поиск заданий", icon: "search" },
  { to: "/support", label: "Поддержка", icon: "support" },
];

function CatalogSearch({ storefront = false }) {
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const term = pathname === "/" ? params.get("q") || "" : "";
  const [value, setValue] = useState(term);

  useEffect(() => setValue(term), [term, pathname]);

  function update(text) {
    setValue(text);
    if (pathname !== "/") return;
    const next = new URLSearchParams(params);
    if (text) next.set("q", text);
    else next.delete("q");
    setParams(next, { replace: true });
  }

  function submit(event) {
    event.preventDefault();
    if (pathname === "/") {
      document.getElementById("catalog")?.scrollIntoView();
    } else {
      navigate({ pathname: "/", search: value ? "?" + new URLSearchParams({ q: value }) : "", hash: "#catalog" });
    }
  }

  return (
    <form className={storefront ? "sf-search" : "catalog-search input-icon"} role="search" onSubmit={submit}>
      {!storefront && <Icon name="search" size={21} />}
      <input type="search" aria-label="Поиск по каталогу"
        placeholder={storefront ? "Поиск в каталоге" : "Искать товары и магазины"}
        value={value} onChange={event => update(event.target.value)} />
      {storefront && (
        <button type="submit" className="icon-btn" aria-label="Показать результаты поиска">
          <Icon name="search" size={19} />
        </button>
      )}
    </form>
  );
}

function useProgress() {
  const [hud, setHud] = useState(null);
  useEffect(() => {
    let current = 0;
    async function refresh() {
      const version = ++current;
      try {
        const { challenges } = await request("/api/academy/challenges");
        if (version === current) {
          setHud({ challenges, total: challenges.length, solved: challenges.filter(item => item.is_solved).length, score: scoreFor(challenges) });
        }
      } catch {
        if (version === current) setHud(previous => previous ?? { error: true, challenges: [] });
      }
    }
    refresh();
    window.addEventListener("mv:progress-changed", refresh);
    return () => {
      current++;
      window.removeEventListener("mv:progress-changed", refresh);
    };
  }, []);
  return hud;
}

function useDefensiveProgress() {
  const [progress, setProgress] = useState(readDefensiveProgress);
  useEffect(() => {
    const refresh = () => setProgress(readDefensiveProgress());
    window.addEventListener(DEFENSIVE_PROGRESS_EVENT, refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    refresh();
    return () => {
      window.removeEventListener(DEFENSIVE_PROGRESS_EVENT, refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return progress;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname, search, hash } = useLocation();
  const [panel, setPanel] = useState(null);
  const [cart, setCart] = useState(null);
  const cartCount = countItems(cart);
  const hud = useProgress();
  const defensiveProgress = useDefensiveProgress();
  const combinedProgress = hud && !hud.error ? {
    solved: hud.solved + defensiveProgress.solved,
    total: hud.total + defensiveProgress.total,
  } : null;
  const storefront = pathname === "/";
  const studying = /^\/(challenges|challenge|path|track|search)(\/|$)/.test(pathname);
  const favoritesKey = "mv_favorites:" + user.username;
  const [favorites, setFavorites] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem(favoritesKey));
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  });

  function toggleFavorite(id) {
    const next = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
    setFavorites(next);
    try { localStorage.setItem(favoritesKey, JSON.stringify(next)); } catch { /* Session only */ }
  }

  useEffect(() => {
    let version = 0;
    async function refresh() {
      const current = ++version;
      try {
        const cart = await loadCart();
        if (current === version) setCart(cart);
      } catch { /* Keep the last known count. */ }
    }
    refresh();
    const unsubscribe = onCartChange(refresh);
    return () => {
      version++;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    setPanel(null);
  }, [pathname, search, hash]);

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  function close() { setPanel(null); }

  const progress = (
    <button className="academy-name" type="button" onClick={() => setPanel("progress")} aria-label="Прогресс и задания">
      <Icon name="academy" size={19} /> MarketVault Academy {hud?.score != null && <b>{hud.score} XP</b>}
    </button>
  );
  const navigation = (compact = false) => (
    <>
      {links.filter(item => !compact || !["/path", "/search"].includes(item.to)).map(item => (
        <NavLink key={item.to} to={item.to} onClick={close}>
          <Icon name={item.icon} size={19} /> {item.label}
        </NavLink>
      ))}
      <button type="button" onClick={() => setPanel("instructor")}>
        <Icon name="book" size={19} /> Инструктор
      </button>
    </>
  );

  const githubLink = (inMenu = false) => (
    <a className={inMenu ? undefined : "icon-btn"} href="https://github.com/Lon-ik/MarketVault-Academy-CTF"
      aria-label="Исходный код MarketVault Academy на GitHub"
      title="Исходный код на GitHub" target="_blank" rel="noopener noreferrer"
      onClick={inMenu ? close : undefined}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"
        aria-hidden="true" focusable="false">
        <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54l-.02-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.64 1.22 3.28.94.1-.73.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.8 10.8 0 0 1 5.64 0c2.15-1.45 3.1-1.15 3.1-1.15.62 1.55.23 2.69.11 2.98a4.35 4.35 0 0 1 1.16 3.02c0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.04.76 2.1l-.01 3.08c0 .3.2.65.78.54A11.25 11.25 0 0 0 12 .75Z" />
      </svg>
      {inMenu && "GitHub"}
    </a>
  );

  const storefrontHeader = storefront ? (
    <header className="sf-store-header">
      <div className="sf-navstrip">
        {progress}
        <nav aria-label="Обучение и поддержка">{navigation()}</nav>
        {githubLink()}
        <ThemeButton />
      </div>
      <div className="sf-mast">
        <div className="sf-brand">
          <button className="sf-pill sf-menu" type="button" aria-label="Меню" aria-expanded={panel === "menu"}
            onClick={() => setPanel("menu")}>
            <Icon name="menu" size={19} />
          </button>
          <Link to="/" className="sf-brand__home" aria-label="MarketVault Academy, на главную">
            <img src="/mark.png" alt="" width="42" height="42" />
            <span>MarketVault<small>Academy</small></span>
          </Link>
          <Link className="sf-pill sf-catalog-link" to="/#catalog" aria-current={hash === "#catalog" ? "location" : undefined}>
            <Icon name="dashboard" size={18} /> Каталог
          </Link>
        </div>
        <CatalogSearch storefront />
        <nav className="sf-utility" aria-label="Магазин">
          <NavLink className="sf-pill sf-cart" to="/checkout" aria-label={"Корзина, " + cartCount}>
            <Icon name="cart" size={18} />
            <span className="sf-cart-label">Корзина</span>
            {cartCount > 0 && <b className="sf-cart-count" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</b>}
          </NavLink>
          <NavLink className="sf-pill sf-account" to="/profile" aria-label="Профиль и кошелёк" title={user.username}>
            <Icon name="profile" size={18} />
            <span className="sf-account-label">Профиль</span>
          </NavLink>
        </nav>
      </div>
    </header>
  ) : null;

  return (
    <div className={storefront ? "shell sf-layout" : "shell"}>
      {!storefront && <>
      <div className="utility">
        <div className="wrap">
          {progress}
          <nav aria-label="Обучение и поддержка">{navigation(studying)}</nav>
          {githubLink()}
          <ThemeButton />
        </div>
      </div>
      <header className={studying ? "topbar topbar--study" : "topbar"}>
        <div className="topbar__inner wrap">
          <button type="button" className="burger icon-btn" aria-label="Меню" aria-expanded={panel === "menu"}
            onClick={() => setPanel("menu")}>
            <Icon name="menu" size={23} />
          </button>
          <Brand />
          <Link className="catalog-link btn" to="/#catalog">
            <Icon name="dashboard" size={18} /> Каталог
          </Link>
          {studying ? (
            <nav className="study-nav" aria-label="Учебные разделы">
              <NavLink to="/path" aria-label="Учебный план"><Icon name="path" /><span>Учебный план</span></NavLink>
              <NavLink to="/search" aria-label="Поиск заданий"><Icon name="search" /><span>Поиск заданий</span></NavLink>
              <button type="button" onClick={() => setPanel("progress")} aria-label="Мой прогресс"
                aria-describedby={combinedProgress ? "study-progress-summary" : undefined}>
                <Icon name="academy" /><span>Мой прогресс</span>
                {combinedProgress && <>
                  <b aria-hidden="true">{combinedProgress.solved}/{combinedProgress.total}</b>
                  <span className="visually-hidden" id="study-progress-summary">
                    Решено {combinedProgress.solved} из {combinedProgress.total}
                  </span>
                </>}
              </button>
            </nav>
          ) : <CatalogSearch />}
          <nav className="account-nav" aria-label="Магазин">
            <Link to="/?saved=1" aria-label={"Избранное, " + favorites.length}>
              <Icon name="heart" size={22} />
              <span>Избранное</span>
            </Link>
            <NavLink to="/checkout" aria-label={"Корзина, " + cartCount}>
              <Icon name="cart" size={22} />
              {cartCount > 0 && <b className="badge">{cartCount > 99 ? "99+" : cartCount}</b>}
              <span>Корзина</span>
            </NavLink>
            <NavLink to="/profile" aria-label="Профиль и кошелёк" title={user.username}>
              <Icon name="profile" size={22} /><span>Профиль</span>
            </NavLink>
          </nav>
        </div>
      </header>
      </>}

      <main className={storefront ? "main wrap sf-main" : "main wrap"}>
        <Outlet key={pathname} context={{ favorites, toggleFavorite, cart, storefrontHeader, openInstructor: () => setPanel("instructor") }} />
      </main>

      {panel === "menu" && (
        <Dialog label="Меню" className="drawer drawer--menu" onClose={close}>
          <header className="drawer__head">
            <h2>Меню</h2>
            <ThemeButton />
            <button type="button" aria-label="Закрыть" className="icon-btn" onClick={close}><Icon name="close" size={20} /></button>
          </header>
          <nav className="menu-nav" aria-label="Разделы">
            {githubLink(true)}
            <Link to="/#catalog" onClick={close}><Icon name="dashboard" size={19} />Каталог</Link>
            <Link to="/?saved=1" onClick={close}><Icon name="heart" size={19} />Избранное</Link>
            <Link to="/checkout" onClick={close}><Icon name="cart" size={19} />Корзина и оплата</Link>
            <Link to="/profile" onClick={close}><Icon name="profile" size={19} />Профиль и кошелёк</Link>
            {progress}
            {navigation()}
            <button type="button" onClick={logout}><Icon name="logout" size={19} />Выйти</button>
          </nav>
        </Dialog>
      )}
      {panel === "progress" && (
        <ChallengesDrawer onClose={close} challenges={hud?.challenges || []} progress={hud}
          defensiveProgress={defensiveProgress} combinedProgress={combinedProgress} />
      )}
      {panel === "instructor" && <Instructor onClose={close} failed={hud?.error} challenges={hud?.challenges} />}

      <footer className="site-footer">
        <div className="wrap">
          <span><Icon name="shield" /> Учебный магазин. Используйте только тестовые данные.</span>
          <Link to="/support">Поддержка</Link>
        </div>
      </footer>
    </div>
  );
}
