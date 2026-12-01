import { FormEvent, useState } from "react";
import { login, register, User } from "../api";

export default function AuthForm({
  onLogin,
}: {
  onLogin: (user: User) => void;
}) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await register(username, email, password);
      onLogin(await login(email, password));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tuntematon virhe");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <h2>{isRegister ? "Rekisteröidy" : "Kirjaudu"}</h2>
      {isRegister && (
        <label>
          Käyttäjänimi
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />
        </label>
      )}
      <label>
        Sähköposti
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </label>
      <label>
        Salasana
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : 1}
          maxLength={128}
          required
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy}>
        {isRegister ? "Rekisteröidy" : "Kirjaudu"}
      </button>
      <button
        type="button"
        className="link"
        onClick={() => {
          setIsRegister(!isRegister);
          setError("");
        }}
      >
        {isRegister ? "Minulla on jo tili" : "Luo uusi tili"}
      </button>
    </form>
  );
}
