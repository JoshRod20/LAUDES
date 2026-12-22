import { useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import RepeatField from "../../components/calendar/RepeatField";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import TimeField from "../../components/ui/TimeField";
import { COL } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import usePushNotify from "../../hooks/usePushNotify";
import { toISO } from "../../lib/dates";
import { create, update } from "../../services/firestore";

/** Crea una actividad nueva o edita una existente (/admin/evento/:eventId/editar). */
export default function EventFormPage() {
  const { eventId } = useParams();
  const { events, loading } = useData();
  const event = events.find((e) => e.id === eventId);
  if (eventId && !event)
    return (
      <Page title="Editar actividad" back>
        <p className="mu">
          {loading ? "Cargando…" : "Esta actividad ya no existe."}
        </p>
      </Page>
    );
  return <EventForm key={eventId || "nueva"} event={event} />;
}

function EventForm({ event }) {
  const toast = useToast(),
    nav = useNavigate();
  const pushNotify = usePushNotify();
  const { events } = useData();
  const {
    values: v,
    bind,
    set,
  } = useForm({
    title: event?.title || "",
    date: event?.date || toISO(new Date()),
    time: event?.time || "19:00",
    place: event?.place || "",
    repeat: event?.repeat || "",
    every: event?.every || 1,
    pinned: !!event?.pinned,
    notify: true,
  });
  // Una actividad que se fija entra al final de las fijadas; luego se puede mover arrastrando
  const lastOrder = Math.max(
    -1,
    ...events.filter((e) => e.pinned).map((e) => e.order ?? -1),
  );
  const submit = async (e) => {
    e.preventDefault();
    if (!v.title.trim() || !v.date)
      return toast("Escribe la actividad y la fecha");
    const every = v.repeat
      ? Math.min(99, Math.max(1, parseInt(v.every) || 1))
      : 1;
    try {
      const data = {
        title: v.title.trim(),
        date: v.date,
        time: v.time || "19:00",
        place: v.place.trim(),
        repeat: v.repeat,
        every,
        pinned: v.pinned,
        // Solo al fijarla por primera vez se manda al final de las fijadas
        ...(v.pinned && !event?.pinned ? { order: lastOrder + 1 } : {}),
      };
      let id = event?.id;
      if (id) await update(COL.events, id, { ...data, updatedAt: Date.now() });
      else id = (await create(COL.events, data)).id;
      toast(event ? "Actividad actualizada" : "Actividad agregada");
      if (v.notify) pushNotify("event", id);
      nav(-1);
    } catch {
      toast("No se pudo guardar");
    }
  };
  return (
    <Page
      title={event ? "Editar actividad" : "Nueva actividad"}
      subtitle="Ensayos, misas, reuniones…"
      back
    >
      <form onSubmit={submit}>
        <Field
          label="Actividad"
          maxLength={80}
          placeholder="Ej. Ensayo general"
          {...bind("title")}
        />
        <Field label="Fecha" type="date" {...bind("date")} />
        <TimeField label="Hora" {...bind("time")} />
        <Field
          label="Lugar"
          maxLength={80}
          placeholder="Salón parroquial"
          {...bind("place")}
        />
        <RepeatField
          repeat={v.repeat}
          every={v.every}
          onChange={({ repeat, every }) => {
            set("repeat", repeat);
            set("every", every);
          }}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={v.pinned}
            onChange={(e) => set("pinned", e.target.checked)}
          />{" "}
          Fijar en el calendario
        </label>
        <p className="mu">
          Las fijadas salen primero y se pueden ordenar arrastrando. Sin repetir
          ni fijar, la tarjeta se quita después de la fecha. Se avisa en Inicio
          2 días antes, y el día anterior se envía una notificación de
          recordatorio.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={v.notify}
            onChange={(e) => set("notify", e.target.checked)}
          />{" "}
          Enviar notificación al coro
        </label>
        <Button type="submit">
          {event ? "Guardar cambios" : "Guardar actividad"}
        </Button>
      </form>
    </Page>
  );
}
