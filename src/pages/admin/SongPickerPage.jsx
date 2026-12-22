import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import NotFound from "../../components/layout/NotFound";
import Button from "../../components/ui/Button";
import Empty from "../../components/ui/Empty";
import Field from "../../components/ui/Field";
import ListCard from "../../components/ui/ListCard";
import ToneCapo from "../../components/agenda/ToneCapo";
import SongPreviewSheet from "../../components/music/SongPreviewSheet";
import "../../styles/actions.css";
import {
  COL,
  PART_LABEL,
  fixedMomentOf,
  momentsFor,
} from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { itemPart, partsOf, shownMoment } from "../../lib/agenda";
import { capoOf, capoText, keyName, toSharp } from "../../lib/music";
import { byTitle, filterSongs } from "../../lib/text";
import { update } from "../../services/firestore";

/** Carpeta · autor: el autor ayuda a distinguir cantos con el mismo nombre. */
const withAuthor = (folder, s) =>
  [folder, String(s.author || "").trim()].filter(Boolean).join(" · ");

/**
 * Agregar cantos. Tocar un canto solo lo marca (queda atenuado con una palomita);
 * los cantos marcados se guardan en la agenda al pulsar "Listo".
 * Una agenda mixta tiene un apartado completo por cada parte, en su orden.
 */
export default function SongPickerPage() {
  const { agendaId } = useParams();
  const { getAgenda, loading } = useData();
  const toast = useToast(),
    nav = useNavigate();
  const [picked, setPicked] = useState([]); // [{ songId, moment, key, capo, part? }] aún sin guardar
  const [saving, setSaving] = useState(false);
  const agenda = getAgenda(agendaId);
  if (!agenda) return <NotFound loading={loading} />;
  const parts = partsOf(agenda);

  const done = async () => {
    if (saving) return;
    // Un canto marcado antes de elegir el momento de la misa queda esperando: hay que elegirlo
    if (picked.some((i) => !i.moment))
      return toast("Elige el momento de la misa de los cantos marcados");
    if (picked.length) {
      setSaving(true);
      try {
        await update(COL.agendas, agenda.id, {
          items: [...(agenda.items || []), ...picked],
        });
        toast(
          picked.length === 1
            ? "1 canto agregado"
            : `${picked.length} cantos agregados`,
        );
      } catch {
        toast("No se pudieron agregar los cantos");
        setSaving(false);
        return;
      }
    }
    nav(`/agenda/${agenda.id}`, { replace: true });
  };

  return (
    <Page title="Agregar cantos" subtitle={agenda.title} back>
      {agenda.type === "mix" ? (
        parts.map((p) => (
          <section key={p}>
            <h2 className="strong">{PART_LABEL[p]}</h2>
            <PartPicker
              agenda={agenda}
              part={p}
              mix
              picked={picked}
              setPicked={setPicked}
            />
          </section>
        ))
      ) : (
        <PartPicker
          agenda={agenda}
          part={agenda.type}
          picked={picked}
          setPicked={setPicked}
        />
      )}
      <Button onClick={done} disabled={saving}>
        {saving
          ? "Guardando…"
          : picked.length
            ? `Listo (${picked.length})`
            : "Listo"}
      </Button>
    </Page>
  );
}

/** Carpeta → subcarpeta → canto (con búsqueda), para una parte de la agenda. */
function PartPicker({ agenda, part, mix, picked, setPicked }) {
  const { songs, categories, folderName, getSong } = useData();
  const toast = useToast();
  const [f, setF] = useState({
    cat: "",
    sub: "",
    moment: "", // hasta que se elija, los cantos marcados quedan "sin momento" (no pasan solos a Entrada)
    q: "",
  });
  const [previewId, setPreviewId] = useState(null); // canto en vista previa
  const isMine = (i) => (mix ? i.part === part : !i.part);
  const set = (k, val) =>
    setF((p) => ({ ...p, [k]: val, ...(k === "cat" ? { sub: "" } : {}) }));
  const on = (k) => (e) => set(k, e.target.value);
  // Al elegir el momento, también se le asigna a los cantos que ya se habían marcado sin momento.
  // Los que ya tenían uno lo conservan; el cambio solo vale para los que se marquen después.
  const setMoment = (moment) => {
    setF((p) => ({ ...p, moment }));
    setPicked((prev) =>
      prev.map((i) => (isMine(i) && !i.moment ? { ...i, moment } : i)),
    );
  };
  const cat = categories.find((c) => c.id === f.cat);
  const fixed = fixedMomentOf(part); // las partes que no son misa tienen momento fijo
  const limit = mix ? 12 : 80; // en mixtas hay varios apartados: listas más cortas
  const all = byTitle(
    filterSongs(
      songs.filter(
        (s) =>
          (!f.cat || s.categoryId === f.cat) && (!f.sub || s.subId === f.sub),
      ),
      f.q,
    ),
  );
  const list = all.slice(0, limit);

  // Cantos que ya estaban guardados en esta parte de la agenda
  const added = (agenda.items || [])
    .map((it, ix) => ({
      ...it,
      ix,
      part: itemPart(agenda, it),
      moment: shownMoment(agenda, it),
      song: getSong(it.songId),
    }))
    .filter((i) => i.song && i.part === part);
  const saved = new Set(added.map((i) => i.songId));
  // Cantos marcados ahora, todavía sin guardar (de esta parte)
  const mine = picked.filter(isMine);
  const chosen = (id) => mine.find((i) => i.songId === id);
  // Marcados que el buscador o los filtros dejaron fuera de la lista: se siguen pudiendo ajustar
  const hidden = mine.filter((i) => !list.some((s) => s.id === i.songId));

  // Al marcar un canto queda con su tono y su capotrasto del cancionero; se cambian ahí mismo.
  const toggle = (s) =>
    setPicked((prev) =>
      prev.some((i) => i.songId === s.id && isMine(i))
        ? prev.filter((i) => !(i.songId === s.id && isMine(i)))
        : [
            ...prev,
            {
              songId: s.id,
              moment: fixed || f.moment,
              key: toSharp(s.key),
              capo: capoOf(s),
              ...(mix ? { part } : {}),
            },
          ],
    );
  const adjust = (id, patch) =>
    setPicked((prev) =>
      prev.map((i) => (i.songId === id && isMine(i) ? { ...i, ...patch } : i)),
    );
  const removeAt = (ix) =>
    update(COL.agendas, agenda.id, {
      items: agenda.items.filter((_, n) => n !== ix),
    }).catch(() => toast("No se pudo quitar"));

  /** La tarjeta de un canto con su botón de vista previa. */
  const withPreview = (s, card) => (
    <div className="pick">
      {card}
      <button
        type="button"
        className="ib peek"
        onClick={() => setPreviewId(s.id)}
        aria-label={`Vista previa de “${s.title}”`}
        title="Vista previa"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.5 12S6 5.5 12 5.5 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
    </div>
  );
  const preview = previewId && getSong(previewId);

  return (
    <>
      {mix &&
        (added.length ? (
          added.map((i) => (
            <div key={i.ix} className="card row">
              <span className="grow">
                <b>{i.song.title}</b>
                <span className="mu block">
                  {!fixed && i.moment + " · "}
                  {[
                    keyName(i.song, i.key || i.song.key),
                    capoText(i.song, i.capo),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <button
                type="button"
                className="x"
                aria-label="Quitar canto"
                onClick={() => removeAt(i.ix)}
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <p className="mu hint">Aún no hay cantos en este apartado.</p>
        ))}
      <Field label="1. Carpeta" as="select" value={f.cat} onChange={on("cat")}>
        <option value="">Todas las carpetas</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Field>
      {cat?.subs?.length > 0 && (
        <Field
          label="2. Subcarpeta"
          as="select"
          value={f.sub}
          onChange={on("sub")}
        >
          <option value="">Todas las subcarpetas</option>
          {cat.subs.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Field>
      )}
      {!fixed && (
        <Field
          label="Momento de la misa"
          as="select"
          value={f.moment}
          onChange={(e) => setMoment(e.target.value)}
        >
          <option value="" disabled>
            Elige el momento
          </option>
          {momentsFor(agenda.format).map((m) => (
            <option key={m}>{m}</option>
          ))}
        </Field>
      )}
      <p className="mu hint">
        {fixed
          ? ""
          : mine.some((i) => !i.moment)
            ? "Elige el momento: se aplicará a los cantos que ya marcaste. "
            : "El momento se aplica a los cantos que marques a partir de ahora. "}
        Al marcar un canto aparecen debajo su tono y su capotrasto para
        ajustarlos. Toca de nuevo el canto para quitarlo.
      </p>
      <Field
        label="3. Canto (busca por nombre o letra)"
        placeholder="Buscar canto"
        value={f.q}
        onChange={on("q")}
      />
      {hidden.length > 0 && (
        <>
          <p className="pickhead">Marcados fuera de esta búsqueda</p>
          {hidden.map((p) => {
            const s = getSong(p.songId);
            return s ? (
              <div key={p.songId}>
                {withPreview(
                  s,
                  <ListCard
                    onClick={() => toggle(s)}
                    title={s.title}
                    subtitle={`Seleccionado${fixed ? "" : " · " + (p.moment || "falta el momento")}${s.author ? " · " + s.author : ""}`}
                    badge={keyName(s, p.key)}
                    selected
                  />,
                )}
                <ToneCapo
                  song={s}
                  tone={p.key}
                  capo={p.capo}
                  onTone={(key) => adjust(p.songId, { key })}
                  onCapo={(capo) => adjust(p.songId, { capo })}
                />
              </div>
            ) : null;
          })}
        </>
      )}
      {list.map((s) => {
        const p = chosen(s.id);
        const already = saved.has(s.id);
        return (
          <div key={s.id}>
            {withPreview(
              s,
              <ListCard
                onClick={() => toggle(s)}
                title={s.title}
                subtitle={
                  already
                    ? "Ya está en la agenda"
                    : p
                      ? `Seleccionado${fixed ? "" : " · " + (p.moment || "falta el momento")}${s.author ? " · " + s.author : ""}`
                      : withAuthor(folderName(s), s)
                }
                badge={keyName(s, p ? p.key : s.key)}
                selected={!!p}
                done={already}
              />,
            )}
            {p && (
              <ToneCapo
                song={s}
                tone={p.key}
                capo={p.capo}
                onTone={(key) => adjust(s.id, { key })}
                onCapo={(capo) => adjust(s.id, { capo })}
              />
            )}
          </div>
        );
      })}
      {all.length > limit && (
        <p className="mu hint">
          Mostrando {limit} de {all.length}. Usa el buscador para encontrar el
          canto.
        </p>
      )}
      {!list.length && <Empty>No hay cantos que coincidan.</Empty>}
      {preview && (
        <SongPreviewSheet
          song={preview}
          tone={chosen(preview.id)?.key}
          capo={chosen(preview.id)?.capo}
          selected={!!chosen(preview.id)}
          onToggle={saved.has(preview.id) ? undefined : () => toggle(preview)}
          onClose={() => setPreviewId(null)}
        />
      )}
    </>
  );
}
