import { momentLabel } from "../../config/constants";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import NotFound from "../../components/layout/NotFound";
import Button from "../../components/ui/Button";
import Empty from "../../components/ui/Empty";
import Field from "../../components/ui/Field";
import ListCard from "../../components/ui/ListCard";
import ToneCapo from "../../components/agenda/ToneCapo";
import { COL, PART_LABEL, fixedMomentOf } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useUnsavedGuard from "../../hooks/useUnsavedGuard"; // CAMBIOS SIN GUARDAR
import { itemPart, momentOf, momentsOfPart, partsOf } from "../../lib/agenda";
import { capoOf, keyName, toSharp } from "../../lib/music";
import { byTitle, filterSongs } from "../../lib/text";
import { update } from "../../services/firestore";
import SelectSheet from "../../components/ui/SelectSheet";

/** Carpeta · autor: el autor ayuda a distinguir cantos con el mismo nombre. */
const withAuthor = (folder, s) =>
  [folder, String(s.author || "").trim()].filter(Boolean).join(" · ");

/** Editar un canto ya agregado a la agenda: cambiar el canto, su momento, su tono, su capotrasto o su parte. */
export default function AgendaItemEditPage() {
  const { agendaId, ix } = useParams();
  const { getAgenda, loading } = useData();
  const agenda = getAgenda(agendaId);
  const n = Number(ix);
  const item = agenda?.items?.[n];
  if (!agenda || !item) return <NotFound loading={loading} />;
  return (
    <ItemForm key={`${agendaId}-${ix}`} agenda={agenda} index={n} item={item} />
  );
}

function ItemForm({ agenda, index, item }) {
  const { songs, categories, folderName, getSong } = useData();
  const toast = useToast(),
    nav = useNavigate();
  const parts = partsOf(agenda);
  const current = getSong(item.songId);

  const [songId, setSongId] = useState(item.songId);
  const [part, setPart] = useState(itemPart(agenda, item));
  const [moment, setMoment] = useState(() =>
    momentOf(itemPart(agenda, item), item.moment, agenda),
  );
  // Tono y capotrasto con los que se va a cantar (se muestran directamente, ya elegidos)
  const [key, setKey] = useState(toSharp(item.key || current?.key || ""));
  const [capo, setCapo] = useState(capoOf(current, item.capo));
  const [f, setF] = useState({ cat: "", sub: "", q: "" });
  const [busy, setBusy] = useState(false);

  // CAMBIOS SIN GUARDAR: se compara con lo que había al abrir la pantalla.
  const [start] = useState(() =>
    JSON.stringify({ songId, part, moment, key, capo }),
  );
  const dirty = JSON.stringify({ songId, part, moment, key, capo }) !== start;

  const set = (k, val) =>
    setF((p) => ({ ...p, [k]: val, ...(k === "cat" ? { sub: "" } : {}) }));
  const on = (k) => (e) => set(k, e.target.value);
  const cat = categories.find((c) => c.id === f.cat);
  const moments = momentsOfPart(part, agenda); // misa o adoración con estructura
  const fixed = moments ? null : fixedMomentOf(part);
  const chosen = getSong(songId);

  // Al cambiar por otro canto, arranca con el tono y el capotrasto de ese canto.
  const pick = (s) => {
    if (s.id === songId) return;
    setSongId(s.id);
    setKey(toSharp(s.key));
    setCapo(capoOf(s));
  };

  const limit = 40;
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

  /** CAMBIOS SIN GUARDAR: guarda sin navegar. Devuelve true si se guardó. */
  const persist = async () => {
    if (busy || !chosen) return false;
    setBusy(true);
    const next = {
      ...item,
      songId: chosen.id,
      moment: momentOf(part, moment, agenda),
      key: toSharp(key || chosen.key),
      capo,
    };
    delete next.part;
    if (agenda.type === "mix") next.part = part;
    try {
      await update(COL.agendas, agenda.id, {
        items: agenda.items.map((it, i) => (i === index ? next : it)),
      });
      toast("Canto actualizado");
      return true;
    } catch {
      toast("No se pudo guardar");
      setBusy(false);
      return false;
    }
  };

  // CAMBIOS SIN GUARDAR: aviso al salir con cambios (Guardar / Descartar / Seguir editando).
  const { allowLeave } = useUnsavedGuard(dirty, persist);

  const save = async () => {
    if (await persist()) {
      allowLeave();
      nav(`/agenda/${agenda.id}`, { replace: true });
    }
  };

  return (
    <Page title="Editar canto" subtitle={agenda.title} back>
      <h2>Canto seleccionado</h2>
      {chosen ? (
        <ListCard
          title={chosen.title}
          subtitle={withAuthor(folderName(chosen), chosen)}
          badge={keyName(chosen, key)}
          selected
        />
      ) : (
        <Empty>Este canto ya no existe. Elige otro.</Empty>
      )}

      {agenda.type === "mix" && (
        <Field
          label="Parte de la agenda"
          as="select"
          value={part}
          onChange={(e) => setPart(e.target.value)}
        >
          {parts.map((p) => (
            <option key={p} value={p}>
              {PART_LABEL[p]}
            </option>
          ))}
        </Field>
      )}
      {!fixed && (
        <Field
          label={
            part === "ad" ? "Momento de la exposición" : "Momento de la misa"
          }
          as="select"
          value={momentOf(part, moment, agenda)}
          onChange={(e) => setMoment(e.target.value)}
        >
          {moments.map((m) => (
            <option key={m} value={m}>
              {momentLabel(m)}
            </option>
          ))}
        </Field>
      )}
      {chosen && (
        <ToneCapo
          solo
          song={chosen}
          tone={key}
          capo={capo}
          onTone={setKey}
          onCapo={setCapo}
        />
      )}

      <h2>Cambiar por otro canto</h2>
      <div className="ss-pair">
        <SelectSheet label="1. Carpeta" value={f.cat} onChange={on("cat")}>
          <option value="">Todas las carpetas</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectSheet>
        {cat?.subs?.length > 0 && (
          <SelectSheet
            label="2. Subcarpeta"
            value={f.sub}
            onChange={on("sub")}
          >
            <option value="">Todas las subcarpetas</option>
            {cat.subs.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </SelectSheet>
        )}
      </div>
      <Field
        label="3. Canto (busca por nombre o letra)"
        placeholder="Buscar canto"
        value={f.q}
        onChange={on("q")}
      />
      {list.map((s) => (
        <ListCard
          key={s.id}
          onClick={() => pick(s)}
          title={s.title}
          subtitle={withAuthor(folderName(s), s)}
          badge={keyName(s, s.id === songId ? key : s.key)}
          selected={s.id === songId}
        />
      ))}
      {all.length > limit && (
        <p className="mu hint">
          Mostrando {limit} de {all.length}. Usa el buscador para encontrar el
          canto.
        </p>
      )}
      {!list.length && <Empty>No hay cantos que coincidan.</Empty>}

      <Button onClick={save} disabled={busy || !chosen}>
        {busy ? "Guardando…" : "Guardar cambios"}
      </Button>
    </Page>
  );
}