import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toggleTheme } from "../theme";
import Icon from "./Icon";

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="MarketVault — на главную">
      <img src="/mark.png" alt="" width="44" height="44" />
      <span>MarketVault</span>
    </Link>
  );
}

export function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function sync() { setTheme(document.documentElement.dataset.theme); }
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const title = theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
  return (
    <button type="button" className="icon-btn theme-toggle" aria-label={title} title={title}
      onClick={() => setTheme(toggleTheme(theme))}>
      <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
    </button>
  );
}
