import Page from "../components/layout/Page";
import Brand from "../components/ui/Brand";
import Button from "../components/ui/Button";
import Segmented from "../components/ui/Segmented";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { resetSeen } from "../hooks/useFlash";
import useInstall from "../hooks/useInstall";
import { keepAwakeSupported, useKeepAwakePref } from "../hooks/useKeepAwake";
import useNavLabels from "../hooks/useNavLabels";
import useSongView from "../hooks/useSongView";
import useNotation from "../hooks/useNotation";
import useTheme, {
  PALETTES,
  PALETTE_GROUPS,
  usePalette,
} from "../hooks/useTheme";
import PushCard from "../components/notices/PushCard";
import { useFont, useTextScale } from "../hooks/useTypography";
import { FONTS, TEXT_SCALE } from "../lib/typography";

const VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "";

/** Ajustes de la PWA: apariencia, cifrado de acordes, instalación, avisos de Inicio y acceso del coordinador. */
export default function SettingsPage() {
  const toast = useToast();
  const { isAdmin, logout } = useAuth();
  const [dark, , setTheme] = useTheme();
  const [palette, setPalette] = usePalette();
  const [notation, setNotation] = useNotation();
  const [scale, setScale] = useTextScale();
  const [font, setFont] = useFont();
  const [navLabels, setNavLabels] = useNavLabels();
  const songView = useSongView("page");
  const { installed, canInstall, ios, install } = useInstall();
  const [keepAwake, setKeepAwake] = useKeepAwakePref();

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
          <div className="card pal-card">
            <div className="set-tx">
              <b>Paleta de colores</b>
              <div className="mu">
                Se combina con el modo claro u oscuro. Se recuerda en este
                dispositivo.
              </div>
            </div>
            {PALETTE_GROUPS.map(([g, name]) => (
              <div key={g}>
                <div className="pal-group">{name}</div>
                <div
                  className="pal-grid"
                  role="group"
                  aria-label={`Paletas ${name}`}
                >
                  {PALETTES.filter((p) => p.group === g).map((p) => {
                    const [a, b] = dark
                      ? [p.swatch[2], p.swatch[3]]
                      : [p.swatch[0], p.swatch[1]];
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className="pal"
                        aria-pressed={palette === p.id}
                        onClick={() => setPalette(p.id)}
                      >
                        <span className="sw" aria-hidden="true">
                          <i style={{ background: a }} />
                          <i style={{ background: b }} />
                        </span>
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card set">
          <div className="set-tx">
            <b>Tamaño de la letra</b>
            <div className="mu">
              De toda la app. Se recuerda en este dispositivo.
            </div>
          </div>
          <div className="stepper" role="group" aria-label="Tamaño de la letra">
            <button
              type="button"
              onClick={() => setScale(scale - TEXT_SCALE.step)}
              disabled={scale <= TEXT_SCALE.min}
              aria-label="Letra más pequeña"
            >
              A−
            </button>
            <button
              type="button"
              className="val"
              onClick={() => setScale(TEXT_SCALE.normal)}
              disabled={scale === TEXT_SCALE.normal}
              aria-label={
                scale === TEXT_SCALE.normal
                  ? "Tamaño normal"
                  : `Tamaño ${scale}%. Tocar para volver al normal`
              }
              title={
                scale === TEXT_SCALE.normal ? "" : "Volver al tamaño normal"
              }
            >
              {scale}%
            </button>
            <button
              type="button"
              onClick={() => setScale(scale + TEXT_SCALE.step)}
              disabled={scale >= TEXT_SCALE.max}
              aria-label="Letra más grande"
            >
              A+
            </button>
          </div>
        </div>
        <div className="card set">
          <div className="set-tx">
            <b>Tipo de fuente</b>
            <div className="mu">
              Se aplica a toda la app, incluida la letra de los cantos.
            </div>
          </div>
          <select
            className="pick"
            aria-label="Tipo de fuente"
            value={font}
            onChange={(e) => setFont(e.target.value)}
          >
            {FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <p className="font-preview" aria-hidden="true">
          <b>Alabad al Señor</b>
          Así se verá el texto de la app. 0123456789
        </p>
        <div className="card set">
          <div className="set-tx">
            <b>Texto en el menú</b>
            <div className="mu">
              Muestra u oculta los nombres bajo los iconos. Se recuerda en este
              dispositivo.
            </div>
          </div>
          <Segmented
            label="Texto en el menú"
            value={navLabels ? "show" : "hide"}
            options={[
              ["show", "Mostrar"],
              ["hide", "Ocultar"],
            ]}
            onChange={(v) => setNavLabels(v === "show")}
          />
        </div>
        <div className="card set">
          <div className="set-tx">
            <b>Columnas en los cantos</b>
            <div className="mu">
              Opción permanente para celular y tablet. Se recuerda en este
              dispositivo.
            </div>
          </div>
          <Segmented
            label="Columnas en los cantos"
            value={songView.twoSaved ? "2" : "1"}
            options={[
              ["1", "Una"],
              ["2", "Dos"],
            ]}
            onChange={(v) => songView.setTwoSaved(v === "2")}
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
        <PushCard />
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
            <b>Mantener la pantalla encendida</b>
            <div className="mu">
              {keepAwakeSupported()
                ? "Evita que el dispositivo se apague o se bloquee mientras la app está abierta. Se recuerda en este dispositivo."
                : "Este navegador no permite mantener la pantalla encendida. Prueba con la última versión de Chrome, Edge o Safari."}
            </div>
          </div>
          {keepAwakeSupported() && (
            <Segmented
              label="Mantener la pantalla encendida"
              value={keepAwake ? "on" : "off"}
              options={[
                ["on", "Sí"],
                ["off", "No"],
              ]}
              onChange={(v) => setKeepAwake(v === "on")}
            />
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
        {isAdmin && (
          <div className="card set">
            <div className="set-tx">
              <b>Panel de estadísticas</b>
              <div className="mu">
                Cantos por categoría, momento y tiempo, uso en agendas y más.
              </div>
            </div>
            <Button className="sm" to="/admin/estadisticas">
              Abrir
            </Button>
          </div>
        )}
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
            <b>LAUDES</b>
            <div className="mu">Agendas, cancionero y calendario del coro.</div>
            {VERSION && <div className="mu">Versión {VERSION}</div>}
          </div>
        </div>
      </section>
    </Page>
  );
}
