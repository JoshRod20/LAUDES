import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useState } from "react";
import Page from "../../components/layout/Page";
import NotFound from "../../components/layout/NotFound";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import TimeField from "../../components/ui/TimeField";
import {
  AGENDA_CHOICES,
  AGENDA_TYPES,
  COL,
  MASS_FORMATS,
  MIX_PARTS,
  MIX_SLOTS,
  PART_LABEL,
} from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import { migrateItems, partsOf } from "../../lib/agenda";
import { create, update } from "../../services/firestore";

/** Una sola pantalla para registrar (/admin/agenda/nueva) o editar (/admin/agenda/:id/editar) cualquier agenda. */
export default function AgendaFormPage() {
  const { agendaId } = useParams();
  const { getAgenda, loading } = useData();
  const agenda = agendaId ? getAgenda(agendaId) : undefined;
  if (agendaId && !agenda) return <NotFound loading={loading} />;
  return <AgendaForm key={agendaId || "nueva"} agenda={agenda} />;
}

function AgendaForm({ agenda }) {
  const editing = !!agenda;
  const tipo = useSearchParams()[0].get("tipo");
  const toast = useToast(),
    nav = useNavigate();
  // Opción elegida en "Tipo de agenda": la de misa se divide en normal, cuaresmal y del Santísimo
  const [choiceId, setChoiceId] = useState(() => {
    if (agenda?.type === "mis")
      return (
        AGENDA_CHOICES.find(
          (c) => c.type === "mis" && c.format === agenda.format,
        ) || AGENDA_CHOICES[0]
      ).id;
    const want = agenda?.type || tipo;
    return AGENDA_CHOICES.some((c) => c.id === want) ? want : "mis";
  });
  const choice = AGENDA_CHOICES.find((c) => c.id === choiceId);
  const type = choice.type;
  // Formato de la misa dentro de una agenda mixta
  const [mixFormat, setMixFormat] = useState(
    MASS_FORMATS[agenda?.format] ? agenda.format : "normal",
  );
  // Exposición del Santísimo: normal (sin estructura) o con sus momentos
  const [adEst, setAdEst] = useState(!!agenda?.adEst);
  const [date0, time0] = (agenda?.dateTime || "").split("T");
  const { values: v, bind } = useForm({
    title: agenda?.title || "",
    date: date0 || "",
    time: time0 || "10:00",
    place: agenda?.place || "",
  });
  const [order, setOrder] = useState(() => {
    const p =
      agenda?.type === "mix"
        ? partsOf(agenda)
        : agenda
          ? [agenda.type, agenda.type === "mis" ? "ad" : "mis"]
          : ["mis", "ad"];
    return [p[0] || "", p[1] || "", p[2] || "", p[3] || ""];
  });
  const [busy, setBusy] = useState(false);
  const t = {
    ...AGENDA_TYPES[type],
    ...choice,
    label: AGENDA_TYPES[type].label,
  };

  const setSlot = (i, val) =>
    setOrder((o) => o.map((x, n) => (n === i ? val : x)));
  const takenByOthers = (i) => order.filter((x, n) => n !== i && x);

  const hasAdoration =
    type === "ad" ||
    (type === "mis" && choice.format === "santisimo") ||
    (type === "mix" &&
      (order.includes("ad") ||
        (order.includes("mis") && mixFormat === "santisimo")));

  const submit = async (e) => {
    e.preventDefault();
    const parts = order.filter(Boolean);
    if (!v.title.trim() || !v.date)
      return toast("Escribe el nombre y la fecha");
    if (!v.time) return toast("Elige una hora válida");
    if (type === "mix" && parts.length < 2)
      return toast("Una agenda mixta necesita al menos 2 partes");
    // Solo importa si hay una parte de misa
    const format =
      type === "mis"
        ? choice.format
        : type === "mix" && parts.includes("mis")
          ? mixFormat
          : "normal";
    const data = {
      title: v.title.trim(),
      type,
      format,
      adEst: hasAdoration && adEst,
      parts: type === "mix" ? parts : [],
      dateTime: `${v.date}T${v.time}`,
      place: (v.place || "").trim(),
    };
    setBusy(true);
    try {
      if (editing) {
        await update(COL.agendas, agenda.id, {
          ...data,
          // Si cambia la fecha, vuelve a regirse solo por ella
          ...(data.dateTime !== agenda.dateTime && {
            archivedAt: null,
            restoredAt: null,
          }),
          items: migrateItems(agenda, type, parts, format, data.adEst),
        });
        toast("Agenda actualizada");
        nav(`/agenda/${agenda.id}`, { replace: true });
      } else {
        const ref = await create(COL.agendas, { ...data, items: [] });
        toast("Agenda creada. Ahora agrega los cantos");
        nav(`/admin/agenda/${ref.id}/cantos`, { replace: true });
      }
    } catch {
      toast("No se pudo guardar");
      setBusy(false);
    }
  };

  return (
    <Page
      title={editing ? "Editar agenda" : "Nueva agenda"}
      subtitle={t.hint}
      back
    >
      <form onSubmit={submit}>
        <Field
          label="Tipo de agenda"
          as="select"
          value={choiceId}
          onChange={(e) => setChoiceId(e.target.value)}
        >
          {AGENDA_CHOICES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Field>
        {editing &&
          (type !== agenda.type ||
            (type === "mis" &&
              choice.format !== (agenda.format || "normal"))) &&
          (agenda.items || []).length > 0 && (
            <p className="mu hint">
              Los cantos ya agregados se conservan y se acomodan a la nueva
              agenda.
            </p>
          )}

        <Field
          label={t.nameLabel}
          maxLength={80}
          placeholder={t.namePh}
          {...bind("title")}
        />

        {type === "mix" &&
          MIX_SLOTS.map((label, i) => (
            <Field
              key={i}
              label={label}
              as="select"
              value={order[i]}
              onChange={(e) => setSlot(i, e.target.value)}
            >
              <option value="" disabled={i < 2}>
                {i < 2 ? "Elige…" : "— Ninguno —"}
              </option>
              {MIX_PARTS.filter((p) => !takenByOthers(i).includes(p)).map(
                (p) => (
                  <option key={p} value={p}>
                    {PART_LABEL[p]}
                  </option>
                ),
              )}
            </Field>
          ))}

        {type === "mix" && order.includes("mis") && (
          <Field
            label="Formato de la misa"
            as="select"
            value={mixFormat}
            onChange={(e) => setMixFormat(e.target.value)}
          >
            {Object.entries(MASS_FORMATS).map(([k, x]) => (
              <option key={k} value={k}>
                {k === "normal" ? "Normal" : x.label}
              </option>
            ))}
          </Field>
        )}

        {hasAdoration && (
          <Field
            label="Exposición del Santísimo"
            as="select"
            value={adEst ? "est" : "libre"}
            onChange={(e) => setAdEst(e.target.value === "est")}
          >
            <option value="libre">Normal (sin estructura)</option>
            <option value="est">Con estructura</option>
          </Field>
        )}

        <Field label="Fecha" type="date" {...bind("date")} />
        <TimeField label="Hora" {...bind("time")} />
        <Field
          label="Lugar (opcional)"
          maxLength={80}
          placeholder="Templo principal"
          {...bind("place")}
        />
        <Button type="submit" disabled={busy}>
          {editing ? "Guardar cambios" : "Guardar y agregar cantos"}
        </Button>
      </form>
    </Page>
  );
}
