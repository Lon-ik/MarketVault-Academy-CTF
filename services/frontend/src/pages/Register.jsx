import { useState } from "react";
import { useAuth } from "../auth";
import AuthLayout, { AuthField } from "../components/AuthLayout";

export default function RegisterPage() {
  const { register } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      await register(form.get("username"), form.get("email"), form.get("password"));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout register>
      <form className="stack" onSubmit={submit}>
        <AuthField label="Логин" id="username" name="username" minLength={3}
          autoComplete="username" placeholder="От 3 символов" />
        <AuthField label="Электронная почта" id="email" name="email" type="email"
          autoComplete="email" placeholder="name@example.test" />
        <AuthField label="Пароль" id="password" name="password" type="password"
          autoComplete="new-password" minLength={6} placeholder="От 6 символов" />
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button className="btn btn--block" type="submit" disabled={busy}>
          {busy ? "Создаю…" : "Создать аккаунт"}
        </button>
      </form>
    </AuthLayout>
  );
}
