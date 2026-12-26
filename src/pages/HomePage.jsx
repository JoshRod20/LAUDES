import { useEffect, useState } from "react";
import Page from "../components/layout/Page";
import AgendaCard from "../components/agenda/AgendaCard";
import EventCard from "../components/calendar/EventCard";
import FlashNotice from "../components/notices/FlashNotice";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import ListCard from "../components/ui/ListCard";
import { AGENDA_TYPES, GROUPS } from "../config/constants";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import useNow from "../hooks/useNow";
import { groupOf } from "../lib/agenda";
import useDragScroll from "../hooks/useDragScroll";
import { isFuture, isPast } from "../lib/dates";
import { sortEvents } from "../lib/events";

// Filtros de Inicio: las secciones de siempre más "Mixtas".
const FILTERS = [...GROUPS, "mix"];
// "Agendas" (mis) sigue incluyendo las mixtas; el filtro "Mixtas" muestra solo esas.
const inFilter = (a, g) => (g === "mix" ? a.type === "mix" : groupOf(a) === g);

export default function HomePage() {
  const { agendas, agendasLoading, events, pending, markSeen } = useData();
  const { isAdmin, known } = useAuth();
  const [f, setF] = useState("all");
    const deslizar = useDragScroll();
  useNow(); // reevalúa cada minuto: al cumplirse 24 h la agenda pasa al historial

  // Avisos visibles en esta visita a Inicio: se quitan con la X, al cambiar de pantalla o al refrescar.
  // Al mostrarse quedan marcados como vistos, así que no vuelven a salir.
  const [seenNow, setSeenNow] = useState({});
  useEffect(() => {
    if (!pending.length) return;
    setSeenNow((s) => {
      const n = { ...s };
      pending.forEach((c) => {
        n[c.key] = c;
      });
      return n;
    });
    markSeen(pending.map((c) => c.key));
  }, [pending, markSeen]);
  const flash = Object.values(seenNow);
  const dismiss = (key) =>
    setSeenNow((s) => {
      const n = { ...s };
      delete n[key];
      return n;
    });

  // Los filtros siempre se muestran. Los títulos de Adoración y Animación solo si hay una próxima.
  const shown =
    f === "all"
      ? GROUPS.filter(
          (g) =>
            g === "mis" || agendas.some((a) => inFilter(a, g) && isFuture(a)),
        )
      : [f];
  const pastCount = agendas.filter(
    (a) => isPast(a) && (f === "all" || inFilter(a, f)),
  ).length;

  // Próximas actividades del calendario (solo se ven en pantallas anchas, en el panel lateral)
  const upcoming = sortEvents(events).slice(0, 3);

  return (
    <Page
      title="Inicio"
      subtitle={known ? (isAdmin ? "Coordinador" : "Corista") : "\u00A0"}
      session
      brand
    >
      <div className="home">
        <div className="home-main">
          {flash.length > 0 && (
            <>
              {flash.map((n) => (
                <FlashNotice
                  key={n.key}
                  notice={n}
                  onClose={() => dismiss(n.key)}
                />
              ))}
              <p className="mu hint">
                Estos avisos se quitan al cerrarlos, al cambiar de pantalla o al
                volver a abrir la app. Siempre están en Calendario.
              </p>
            </>
          )}
          <div className="home-bar">
            {isAdmin && (
              <Button
                className="new"
                to={`/admin/agenda/nueva?tipo=${f === "all" ? "mis" : f}`}
              >
                Nueva agenda
              </Button>
            )}
            <div className="filtros">
              <div className="chips" ref={deslizar}>
                {FILTERS.map((k, i) => (
                  <button
                    key={k}
                    className={`chip ${f === k ? "on" : ""}`}
                    aria-pressed={f === k}
                    style={{
                      "--c": AGENDA_TYPES[k].color,
                      "--i": i, // turno en la animación de entrada
                      ...(k === "mis" && { "--on": "var(--on-acc)" }),
                    }}
                    onClick={() => setF(f === k ? "all" : k)}
                  >
                    {AGENDA_TYPES[k].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {shown.map((g) => {
            const list = agendas
              .filter((a) => inFilter(a, g) && isFuture(a))
              .sort((x, y) => new Date(x.dateTime) - new Date(y.dateTime));
            return (
              <section key={g}>
                <h2>{AGENDA_TYPES[g].section}</h2>
                {list.map((a) => (
                  <AgendaCard key={a.id} agenda={a} />
                ))}
                {!list.length &&
                  (agendasLoading ? (
                    <Empty>
                      Cargando agendas… si la red está lenta puede tardar un
                      poco.
                    </Empty>
                  ) : (
                    <Empty>No hay nada próximo en esta categoría.</Empty>
                  ))}
              </section>
            );
          })}
        </div>

        <aside className="home-side">
          <h2 className="strong">Historial</h2>
          <ListCard
            to={`/historial?tipo=${f}`}
            title={f === "all" ? "Todo lo pasado" : AGENDA_TYPES[f].past}
            subtitle="Se conservan los últimos 3 meses"
            badge={pastCount}
          />
          <div className="home-up">
            <h2>Próximas actividades</h2>
            {upcoming.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
            {!upcoming.length && (
              <Empty>No hay actividades en el calendario.</Empty>
            )}
            <ListCard to="/calendario" title="Ver calendario completo" />
          </div>
        </aside>
      </div>
    </Page>
  );
}