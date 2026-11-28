import Page from "../components/layout/Page";
import Brand from "../components/ui/Brand";
import Button from "../components/ui/Button";
import Segmented from "../components/ui/Segmented";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { resetSeen } from "../hooks/useFlash";
import useInstall from "../hooks/useInstall";
import useNotation from "../hooks/useNotation";
import useTheme from "../hooks/useTheme";

const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "";

/** Ajustes de la PWA: apariencia, cifrado de acordes, instalación, avisos de Inicio y acceso del coordinador. */
export default function SettingsPage() {
  const toast = useToast();
  const { isAdmin, logout } = useAuth();
  const [dark, , setTheme] = useTheme();
  const [notation, setNotation] = useNotation();
  const { installed, canInstall, ios, install } = useInstall();

  const doInstall = async () => {
    if (await install()) toast("App instalada");
  };
  const doLogout = async () => {
    try {
      await logout();
      toast("Sesión cerrada");
    } catch {
      toast("No se pudo cerrar la sesión");
    }
  };
  const showAgain = () => {
    resetSeen();
    toast("Los avisos recientes volverán a salir al reabrir la app");
  };

  return (
    <Page title="Ajustes" subtitle="Preferencias de la app en este dispositivo">
      <section className="zone">
        <h2>Apariencia</h2>
        <div className="card set">
          <div className="set-tx">
            <b>Modo de color</b>
            <div className="mu">Se recuerda en este dispositivo.</div>
          </div>
          <Segmented
            label="Modo de color"
            value={dark ? "dark" : "light"}
            options={[
              ["light", "Claro"],
              ["dark", "Oscuro"],
            ]}
            onChange={setTheme}
          />
        </div>
        <div className="card set">
          <div className="set-tx">
            <b>Cifrado de acordes</b>
            <div className="mu">Es: Do Re Mi · Eng: C D E</div>
          </div>
          <Segmented
            label="Cifrado de acordes"
            value={notation}
            options={[
              ["es", "Es"],
              ["en", "Eng"],
            ]}
            onChange={setNotation}
          />
        </div>
      </section>

      <section className="zone">
        <h2>Aplicación</h2>
        <div className="card set">
          <div className="set-tx">
            <b>Instalar en el dispositivo</b>
            <div className="mu">
              {installed
                ? "La app ya está instalada en este dispositivo."
                : canInstall
                  ? "Ábrela como una app, sin la barra del navegador."
                  : ios
                    ? "En Safari toca Compartir y luego «Agregar a pantalla de inicio»."
                    : "Usa el menú del navegador y elige «Instalar aplicación»."}
            </div>
          </div>
          {!installed && canInstall && (
            <button type="button" className="btn" onClick={doInstall}>
              Instalar
            </button>
          )}
        </div>
        <div className="card set">
          <div className="set-tx">
            <b>Avisos en Inicio</b>
            <div className="mu">
              Vuelve a mostrar los avisos recientes que ya cerraste.
            </div>
          </div>
          <button type="button" className="btn alt" onClick={showAgain}>
            Mostrar de nuevo
          </button>
        </div>
      </section>

      <section className="zone">
        <h2>{isAdmin ? "Sesión" : "Coordinador"}</h2>
        {isAdmin ? (
          <div className="card set">
            <div className="set-tx">
              <b>Cuenta de coordinador</b>
              <div className="mu">Cierra la sesión en este dispositivo.</div>
            </div>
            <button type="button" className="btn alt dg" onClick={doLogout}>
              Cerrar sesión
            </button>
          </div>
        ) : (
          <div className="card set">
            <div className="set-tx">
              <b>Acceso de coordinador</b>
              <div className="mu">
                Inicia sesión para administrar agendas, cantos y avisos.
              </div>
            </div>
            <Button
              className="sm"
              to="/coordinador"
              state={{ from: { pathname: "/ajustes" } }}
            >
              Iniciar sesión
            </Button>
          </div>
        )}
      </section>

      <section className="zone">
        <h2>Acerca de</h2>
        <div className="card about">
          <Brand size={64} name={false} />
          <div className="set-tx">
            <b>LAUDATIO</b>
            <div className="mu">Agendas, cancionero y calendario del coro.</div>
            {VERSION && <div className="mu">Versión {VERSION}</div>}
          </div>
        </div>
      </section>
    </Page>
  );
}
