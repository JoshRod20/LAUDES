import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Page from "../components/layout/Page";
import NotFound from "../components/layout/NotFound";
import SongRow from "../components/music/SongRow";
import ActionBar from "../components/ui/ActionBar";
import Empty from "../components/ui/Empty";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast, useConfirm } from "../context/ToastContext";
import { deleteSubfolder } from "../services/catalog";
import { byTitle, filterSongs } from "../lib/text";

export default function SubfolderPage() {
  const { catId, subId } = useParams();
  const { getCategory, songs, loading } = useData();
  const { isAdmin } = useAuth();
  const toast = useToast(),
    ask = useConfirm(),
    nav = useNavigate();
  const [q, setQ] = useState("");
  const cat = getCategory(catId),
    sub = cat?.subs?.find((b) => b.id === subId);
  if (!sub) return <NotFound loading={loading} />;
  const list = byTitle(
    filterSongs(
      songs.filter((s) => s.categoryId === cat.id && s.subId === sub.id),
      q,
    ),
  );
    const del = async () => {
    if (
      !(await ask({
        title: "¿Eliminar la subcarpeta?",
        message: "Sus cantos se quedan en la categoría.",
        confirmLabel: "Eliminar",
      }))
    )
      return;
    try {
      await deleteSubfolder(cat, sub.id);
      toast("Subcarpeta eliminada");
      nav(-1);
    } catch {
      toast("No se pudo eliminar");
    }
  };
  return (
    <Page
      title={sub.name}
      subtitle={`${cat.name} · ${list.length} cantos`}
      back
      color={cat.color}
    >
      <input
        placeholder={`Buscar en ${sub.name}`}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {list.map((s) => (
        <SongRow key={s.id} song={s} />
      ))}
      {!list.length && (
        <Empty>
          No hay cantos aquí.
          {isAdmin &&
            " Usa “Agregar” para traer uno ya registrado o una subcarpeta completa."}
        </Empty>
      )}
      {isAdmin && (
        <ActionBar
          items={[
            {
              icon: "plus",
              label: "Agregar",
              full: "Agregar un canto o una subcarpeta ya registrados",
              to: `/admin/agregar-existente?cat=${cat.id}&sub=${sub.id}`,
            },
            {
              icon: "edit",
              label: "Editar",
              full: "Editar subcarpeta",
              to: `/admin/categoria/${cat.id}/subcarpeta/${sub.id}/editar`,
            },
            {
              icon: "del",
              label: "Eliminar",
              full: "Eliminar subcarpeta",
              onClick: del,
              danger: true,
            },
          ]}
        />
      )}
    </Page>
  );
}
