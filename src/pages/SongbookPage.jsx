import { useEffect, useMemo, useState } from "react";

import Page from "../components/layout/Page";
import SongRow from "../components/music/SongRow";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import ListCard from "../components/ui/ListCard";

import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";

import useDragSort from "../hooks/useDragSort";

import { isOther, sortCategories } from "../lib/category";
import { byTitle, filterSongs } from "../lib/text";

import { saveCategoryOrder } from "../services/catalog";
import { cardOf } from "../lib/coverImage";

/** Lista de categorías que el coordinador puede ordenar arrastrando. */
function CategoryList({ list, songs, isAdmin }) {
  const toast = useToast();
  const [dragIds, setDragIds] = useState(null);

  const baseIds = list.map((c) => c.id);
  const key = baseIds.join();

  const ids = dragIds || baseIds;

  useEffect(() => {
    if (dragIds && dragIds.join() === key) {
      setDragIds(null);
    }
  }, [dragIds, key]);

  const { ref, start, dragging } = useDragSort({
    ids,
    setIds: setDragIds,
    onDrop: (next) => {
      if (next.join() !== key) {
        saveCategoryOrder(next).catch(() => {
          toast("No se pudo guardar el orden");
          setDragIds(null);
        });
      }
    },
  });

  const cards = ids
    .map((id) => list.find((c) => c.id === id))
    .filter(Boolean)
    .map((c) => (
      <div
        key={c.id}
        ref={ref(c.id)}
        className={`sortrow ${dragging === c.id ? "dragging" : ""}`}
      >
        <ListCard
          to={`/cancionero/${c.id}`}
          dot={c.color}
          title={c.name}
          badge={`${songs.filter((s) => s.categoryId === c.id).length} cantos`}
          {...cardOf(c)}
        />

        {isAdmin && (
          <button
            type="button"
            className="grip"
            aria-label={`Mover ${c.name}`}
            onPointerDown={(e) => start(c.id, e)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M3 6.25h12M3 11.75h12"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    ));

  return <div className="cat-grid">{cards}</div>;
}

export default function SongbookPage() {
  const { categories: raw, songs, folderName } = useData();
  const categories = useMemo(() => sortCategories(raw), [raw]);

  const { isAdmin } = useAuth();
  const [q, setQ] = useState("");

  const main = categories.filter((c) => !isOther(c));
  const others = categories.filter(isOther);

  const filteredSongs = useMemo(
    () => byTitle(filterSongs(songs, q)),
    [songs, q],
  );

  return (
    <Page title="Cancionero" subtitle="Carpetas, subcarpetas y cantos">
      <input
        placeholder="Buscar por nombre o letra"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {/* Acciones de administrador */}

      {isAdmin && (
        <div className="topbtns">
          {categories.length > 0 && (
            <Button to="/admin/canto/nuevo">Nuevo canto</Button>
          )}
          {categories.length > 0 && (
            <Button variant="alt" to="/admin/agregar-existente">
              Agregar existente
            </Button>
          )}
          <Button variant="alt" to="/admin/categoria/nueva">
            Nueva categoría
          </Button>
        </div>
      )}

      {q.trim() ? (
        <>
          {filteredSongs.map((s) => (
            <SongRow key={s.id} song={s} note={folderName(s)} />
          ))}

          {!filteredSongs.length && <Empty>No hay cantos que coincidan.</Empty>}
        </>
      ) : (
        <>
          {isAdmin && categories.length > 1 && (
            <p className="mu hint">
              Arrastra el asa de la derecha para ordenar las categorías.
            </p>
          )}

          <CategoryList list={main} songs={songs} isAdmin={isAdmin} />

          {others.length > 0 && (
            <>
              <h2>Otras categorías</h2>

              <CategoryList list={others} songs={songs} isAdmin={isAdmin} />
            </>
          )}

          {!categories.length && (
            <Empty>
              {isAdmin
                ? "Crea tu primera categoría para empezar."
                : "Aún no hay cantos. El coordinador los agregará."}
            </Empty>
          )}
        </>
      )}
    </Page>
  );
}