import { useState } from "react";
import { useAuth } from "../auth";
import AuthLayout, { AuthField } from "../components/AuthLayout";
import Icon from "../components/Icon";

const DEMOS = [
  { username: "student", password: "student123", icon: "profile", role: "Покупатель" },
  { username: "admin", password: "admin123", icon: "shield", role: "Администратор" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message === "invalid credentials" ? "Неверный логин или пароль." : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <form className="stack" onSubmit={submit}>
        <AuthField label="Логин" id="username" autoComplete="username" placeholder="Введите логин"
          value={username} onChange={event => setUsername(event.target.value)} />
        <AuthField label="Пароль" id="password" type="password" autoComplete="current-password"
          placeholder="Введите пароль" value={password} onChange={event => setPassword(event.target.value)} />
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button className="btn btn--block" type="submit" disabled={busy}>
          {busy ? "Проверяю…" : "Войти"} <Icon name="arrow" size={19} />
        </button>
      </form>
      <div className="divider">Демо-аккаунты</div>
      <div className="demo-row">
        {DEMOS.map(demo => (
          <button type="button" key={demo.username} disabled={busy}
            aria-pressed={username === demo.username && password === demo.password}
            title={"Подставить " + demo.username + " / " + demo.password}
            onClick={() => { setUsername(demo.username); setPassword(demo.password); setError(""); }}>
            <Icon name={demo.icon} size={19} />
            <span>{demo.role}<small>{demo.username}</small></span>
          </button>
        ))}
      </div>
    </AuthLayout>
  );
}
