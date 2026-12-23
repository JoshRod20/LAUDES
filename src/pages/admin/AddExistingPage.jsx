import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import Button from "../../components/ui/Button";
import Empty from "../../components/ui/Empty";
import Field from "../../components/ui/Field";
import ListCard from "../../components/ui/ListCard";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { isOther } from "../../lib/category";
import { byTitle, filterSongs } from "../../lib/text";
import { addSongs, addSubfolders } from "../../services/library";
import SelectSheet from "../../components/ui/SelectSheet";

/**
 * Registrar en una carpeta algo que ya existe en otra: un canto (o varios) o una subcarpeta completa.
 * Se elige el destino (tiempo litúrgico y subcarpeta) y se crea como si fuera nuevo:
 * es una copia independiente, no lleva ninguna referencia a de dónde salió.
 */
export default function AddExistingPage() {
  const { categories, songs, folderName } = useData();
  const toast = useToast(),
    nav = useNavigate();
  const [params] = useSearchParams();

  // Destino (se rellena si se llegó desde una categoría o subcarpeta)
  const [dest, setDest] = useState({
    cat: params.get("cat") || categories[0]?.id || "",
    sub: params.get("sub") || "",
  });
  // Si se entró directo a esta página y los datos aún no habían cargado, se elige la primera categoría
  if (!dest.cat && categories[0]) setDest({ cat: categories[0].id, sub: "" });
  const destCat = categories.find((c) => c.id === dest.cat);
  const direct = isOther(destCat); // categoría sin subcarpetas
  const destSubs = destCat?.subs || [];
  const setCat = (id) => setDest({ cat: id, sub: "" });

  const [tab, setTab] = useState("song"); // "song" | "folder"
  const [f, setF] = useState({ cat: "", sub: "", q: "" });
  const [ids, setIds] = useState([]); // cantos elegidos
  const [folders, setFolders] = useState([]); // subcarpetas elegidas ("catId/subId")
  const [folderCat, setFolderCat] = useState(""); // filtro de la pestaña "Subcarpeta completa"
  const [busy, setBusy] = useState(false);

  const set = (k, val) =>
    setF((p) => ({ ...p, [k]: val, ...(k === "cat" ? { sub: "" } : {}) }));
  const on = (k) => (e) => set(k, e.target.value);
  const fcat = categories.find((c) => c.id === f.cat);

  // --- Un canto ---
  const limit = 60;
  const all = byTitle(
    filterSongs(
      songs.filter(
        (s) =>
          !(
            s.categoryId === dest.cat && (direct ? true : s.subId === dest.sub)
          ) &&
          (!f.cat || s.categoryId === f.cat) &&
          (!f.sub || s.subId === f.sub),
      ),
      f.q,
    ),
  );
  const list = all.slice(0, limit);
  const toggleSong = (id) =>
    setIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // --- Subcarpeta completa ---
  const options = categories.flatMap((c) =>
    isOther(c)
      ? []
      : (c.subs || []).map((b) => ({
          key: `${c.id}/${b.id}`,
          cat: c,
          sub: b,
          songs: songs.filter((s) => s.categoryId === c.id && s.subId === b.id),
        })),
  );
  const shownOptions = options.filter(
    (o) => !folderCat || o.cat.id === folderCat,
  );
  const toggleFolder = (k) =>
    setFolders((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const picked = options.filter((o) => folders.includes(o.key));
  const folderSongs = picked.reduce((n, o) => n + o.songs.length, 0);

  const total = ids.length + folderSongs;

  const save = async () => {
    if (busy || !total) return;
    if (!destCat) return toast("Elige el tiempo litúrgico de destino");
    if (ids.length && !direct && !dest.sub)
      return toast(
        destSubs.length
          ? "Elige la subcarpeta de destino"
          : "Esa categoría aún no tiene subcarpetas. Crea una primero",
      );
    setBusy(true);
    try {
      if (ids.length)
        await addSongs(
          songs.filter((s) => ids.includes(s.id)),
          destCat.id,
          direct ? "" : dest.sub,
        );
      if (picked.length)
        await addSubfolders(
          destCat,
          picked.map((o) => ({ name: o.sub.name, songs: o.songs })),
          songs,
        );
      toast("Agregado");
      nav(-1);
    } catch {
      toast("No se pudo agregar");
      setBusy(false);
    }
  };

  if (!categories.length)
    return (
      <Page title="Agregar existente" back>
        <Empty>Primero crea una categoría en el Cancionero.</Empty>
      </Page>
    );

  return (
    <Page
      title="Agregar existente"
      subtitle="Un canto o una subcarpeta ya registrados"
      back
    >
      <h2>Destino</h2>
      <div className="ss-pair">
        <SelectSheet
          label="Tiempo litúrgico"
          value={dest.cat}
          onChange={(e) => setCat(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectSheet>
        {!direct && tab === "song" && (
          <SelectSheet
            label="Subcarpeta"
            value={dest.sub}
            onChange={(e) => setDest((p) => ({ ...p, sub: e.target.value }))}
          >
            <option value="">
              {destSubs.length ? "Elige la subcarpeta" : "Sin subcarpetas aún"}
            </option>
            {destSubs.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </SelectSheet>
        )}
      </div>
      {tab === "folder" && !direct && (
        <p className="mu hint">
          La subcarpeta se creará en “{destCat?.name}” con su mismo nombre.
        </p>
      )}

      <div className="addtabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "song"}
          onClick={() => setTab("song")}
        >
          Un canto{ids.length ? ` (${ids.length})` : ""}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "folder"}
          onClick={() => setTab("folder")}
        >
          Subcarpeta completa{folders.length ? ` (${folders.length})` : ""}
        </button>
      </div>

      {tab === "song" && (
        <>
          <div className="ss-pair">
            <SelectSheet
              label="Buscar en la carpeta"
              value={f.cat}
              onChange={on("cat")}
            >
              <option value="">Todas las carpetas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectSheet>
            {fcat?.subs?.length > 0 && (
              <SelectSheet
                label="Subcarpeta"
                value={f.sub}
                onChange={on("sub")}
              >
                <option value="">Todas las subcarpetas</option>
                {fcat.subs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </SelectSheet>
            )}
          </div>
          <Field
            label="Canto (busca por nombre o letra)"
            placeholder="Buscar canto"
            value={f.q}
            onChange={on("q")}
          />
          <section className="picklist">
            {list.map((s) => (
              <ListCard
                key={s.id}
                onClick={() => toggleSong(s.id)}
                title={s.title}
                subtitle={[folderName(s), String(s.author || "").trim()]
                  .filter(Boolean)
                  .join(" · ")}
                selected={ids.includes(s.id)}
              />
            ))}
          </section>
          {all.length > limit && (
            <p className="mu hint">
              Mostrando {limit} de {all.length}. Usa el buscador para encontrar
              el canto.
            </p>
          )}
          {!list.length && <Empty>No hay cantos que coincidan.</Empty>}
        </>
      )}

      {tab === "folder" && (
        <>
          <SelectSheet
            label="Filtrar por tiempo litúrgico"
            value={folderCat}
            onChange={(e) => setFolderCat(e.target.value)}
          >
            <option value="">Todos los tiempos litúrgicos</option>
            {categories
              .filter((c) => options.some((o) => o.cat.id === c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </SelectSheet>
          <section className="picklist">
            {shownOptions.map((o) => (
              <ListCard
                key={o.key}
                folder
                onClick={() => toggleFolder(o.key)}
                title={o.sub.name}
                subtitle={o.cat.name}
                badge={o.songs.length}
                selected={folders.includes(o.key)}
              />
            ))}
          </section>
          {!shownOptions.length && (
            <Empty>No hay subcarpetas registradas.</Empty>
          )}
        </>
      )}

      <Button onClick={save} disabled={busy || !total}>
        {busy
          ? "Agregando…"
          : total
            ? `Agregar ${total} ${total === 1 ? "canto" : "cantos"} a ${destCat?.name || "…"}`
            : "Elige cantos o una subcarpeta"}
      </Button>
    </Page>
  );
}