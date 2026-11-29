import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Page from "../components/layout/Page";
import NotFound from "../components/layout/NotFound";
import SongRow from "../components/music/SongRow";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import SubfolderList from "../components/music/SubfolderList";

import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast, useConfirm } from "../context/ToastContext";

import { deleteCategory } from "../services/catalog";
import { isOther } from "../lib/category";
import { byTitle, filterSongs } from "../lib/text";

import ActionBar from "../components/ui/ActionBar";

export default function CategoryPage() {
  const { catId } = useParams();
  const { getCategory, songs, loading } = useData();
  const { isAdmin } = useAuth();

  const toast = useToast();
  const ask = useConfirm();
  const nav = useNavigate();

  const [q, setQ] = useState("");

  const cat = getCategory(catId);

  if (!cat) return <NotFound loading={loading} />;

  // "Otras categorías": guardan los cantos directamente.
  const other = isOther(cat);

  const subs = cat.subs || [];
  const all = songs.filter((s) => s.categoryId === cat.id);
  const searching = !!q.trim();

  const loose = byTitle(
    filterSongs(
      searching ? all : all.filter((s) => !subs.some((b) => b.id === s.subId)),
      q,
    ),
  );

  // Eliminar categoría.
  const del = async () => {
    if (
      !(await ask({
        title: `¿Eliminar “${cat.name}”?`,
        message: `También se eliminarán sus ${all.length} cantos. Esta acción no se puede deshacer.`,
        confirmLabel: "Eliminar",
      }))
    )
      return;

    try {
      await deleteCategory(cat.id);
      toast("Categoría eliminada");
      nav("/cancionero", { replace: true });
    } catch {
      toast("No se pudo eliminar");
    }
  };

  return (
    <Page
      title={cat.name}
      subtitle={
        other
          ? `${all.length} cantos`
          : `${all.length} cantos · ${subs.length} subcarpetas`
      }
      back
      color={cat.color}
    >
      {/* Buscador */}
      <input
        placeholder={`Buscar en ${cat.name}`}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {/* Subcarpetas */}
      {!other && !searching && subs.length > 0 && (
        <>
          {isAdmin && subs.length > 1 && (
            <p className="mu hint">
              Arrastra el asa de la derecha para ordenar las subcarpetas.
            </p>
          )}
          <SubfolderList cat={cat} songs={all} isAdmin={isAdmin} />
        </>
      )}

      {/* Cantos */}
      {loose.map((s) => (
        <SongRow key={s.id} song={s} />
      ))}

      {/* Estado vacío */}
      {!loose.length && (searching || !subs.length) && (
        <Empty>
          {searching
            ? "No hay cantos que coincidan."
            : isAdmin
              ? other
                ? "Esta categoría está vacía. Agrega cantos con “Nuevo canto” o usa “Agregar” para traer uno ya registrado."
                : "Esta categoría está vacía. Crea una subcarpeta o usa “Agregar” para traer una ya registrada."
              : "Esta categoría está vacía."}
        </Empty>
      )}

      {/* Acciones de administrador */}
      {isAdmin && (
        <ActionBar
          items={[
            ...(other
              ? []
              : [
                  {
                    icon: "add",
                    label: "Subcarpeta",
                    full: "Nueva subcarpeta",
                    to: `/admin/categoria/${cat.id}/subcarpeta/nueva`,
                  },
                ]),
            {
              icon: "plus",
              label: "Agregar",
              full: "Agregar un canto o una subcarpeta ya registrados",
              to: `/admin/agregar-existente?cat=${cat.id}`,
            },
            {
              icon: "edit",
              label: "Editar",
              full: "Editar categoría",
              to: `/admin/categoria/${cat.id}/editar`,
            },
            {
              icon: "del",
              label: "Eliminar",
              full: "Eliminar categoría",
              onClick: del,
              danger: true,
            },
          ]}
        />
      )}
    </Page>
  );
}
