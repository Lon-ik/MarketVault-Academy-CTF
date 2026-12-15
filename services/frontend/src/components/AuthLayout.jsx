import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth";
import Brand, { ThemeButton } from "./Brand";
import Icon from "./Icon";

export function AuthField({ label, type = "text", ...props }) {
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  return (
    <div className="field">
      <label htmlFor={props.id}>{label}</label>
      <div className="input-icon">
        <Icon name={password ? "lock" : type === "email" ? "mail" : "profile"} size={19} />
        <input type={visible ? "text" : type} required {...props} />
        {password && (
          <button type="button" className="icon-btn" aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
            onClick={() => setVisible(!visible)}>
            <Icon name={visible ? "eyeOff" : "eye"} size={19} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthLayout({ register, children }) {
  const { user, loading } = useAuth();
  const { state } = useLocation();
  if (loading) return <div className="loading-screen">Проверяю сессию…</div>;
  if (user) return <Navigate to={state?.from || "/"} replace />;

  return (
    <div className="auth wrap">
      <header className="auth__header">
        <Brand />
        <ThemeButton />
      </header>
      <main className="auth__main">
        <section className="auth__aside">
          <img className="auth__art" src="/academy-lab.svg" width="640" height="416" alt="" />
          <div className="auth__copy">
            <span className="academy-name"><Icon name="academy" size={22} /> MarketVault Academy</span>
            <h2>Практика по<br />веб-безопасности</h2>
            <p>40 заданий с разбором: 32 задачи по стенду и 8 на разбор ситуаций.</p>
          </div>
        </section>
        <section className="auth__card">
          <h1>{register ? "Регистрация" : "Вход в аккаунт"}</h1>
          <p className="muted">{register
            ? "Создайте учебный аккаунт для сохранения прогресса."
            : "Введите данные аккаунта или выберите демо."}</p>
          {children}
          <p className="auth__switch">
            {register ? "Уже есть аккаунт? " : "Нет аккаунта? "}
            <Link to={register ? "/login" : "/register"} state={state}>
              {register ? "Войти" : "Зарегистрироваться"}
            </Link>
          </p>
        </section>
      </main>
      <footer className="auth__foot">
        <Icon name="shield" /> Учебный магазин. Используйте только тестовые данные.
      </footer>
    </div>
  );
}
