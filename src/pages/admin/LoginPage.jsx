import { useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import Button from "../../components/ui/Button";
import Brand from "../../components/ui/Brand";
import Field from "../../components/ui/Field";
import { useAuth } from "../../context/AuthContext";
import useForm from "../../hooks/useForm";
import useKeyboardLift from "../../hooks/useKeyboardLift";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export default function LoginPage() {
  const { login, isAdmin, loading } = useAuth();
  const loc = useLocation();
  const { values, bind } = useForm({ email: "", password: "" });
  const [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  const rootRef = useRef(null);
  useKeyboardLift(rootRef);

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
    <main className="login" ref={rootRef}>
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
        <label className="field">
          <span>Contraseña</span>
          <div className="pw-wrap">
            <input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              {...bind("password")}
            />
            <button
              type="button"
              className="pw-eye"
              aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={show}
              onMouseDown={(e) => e.preventDefault()} // no le quita el foco al campo (el teclado no se cierra)
              onClick={() => setShow((s) => !s)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
                {...P}
              >
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                <circle cx="12" cy="12" r="3" />
                {show && <path d="M4 4l16 16" />}
              </svg>
            </button>
          </div>
        </label>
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
      <div className="kb-space" aria-hidden="true" />
    </main>
  );
}
