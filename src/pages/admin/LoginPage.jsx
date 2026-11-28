import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import Button from "../../components/ui/Button";
import Brand from "../../components/ui/Brand";
import Field from "../../components/ui/Field";
import { useAuth } from "../../context/AuthContext";
import useForm from "../../hooks/useForm";

export default function LoginPage() {
  const { login, isAdmin, loading } = useAuth();
  const loc = useLocation();
  const { values, bind } = useForm({ email: "", password: "" });
  const [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  if (!loading && isAdmin)
    return <Navigate to={loc.state?.from?.pathname || "/"} replace />;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await login(values.email.trim(), values.password);
    } catch (x) {
      setErr(
        x.message === "not-admin"
          ? "Esta cuenta no tiene permisos de coordinador."
          : "Correo o contraseña incorrectos.",
      );
    }
    setBusy(false);
  };
  return (
    <main className="login">
      <Brand size={96} />
      <h1>Acceso del coordinador</h1>
      <p className="mu">
        Solo para administrar el contenido. Los coristas no necesitan cuenta.
      </p>
      <form onSubmit={submit}>
        <Field
          label="Correo"
          type="email"
          autoComplete="username"
          required
          {...bind("email")}
        />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          {...bind("password")}
        />
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </Button>
        <Button to="/" variant="alt">
          Volver al inicio
        </Button>
      </form>
    </main>
  );
}
