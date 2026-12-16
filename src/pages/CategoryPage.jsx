import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Page from "../components/layout/Page";
import CoverHero from "../components/music/CoverHero";
import CoverAddButton from "../components/music/CoverAddButton";
import CoverEditor from "../components/music/CoverEditor";
import NotFound from "../components/layout/NotFound";
import SongRow from "../components/music/SongRow";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import SubfolderList from "../components/music/SubfolderList";

import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast, useConfirm } from "../context/ToastContext";

import { deleteCategory } from "../services/catalog";
import { update } from "../services/firestore";
import { COVER_DEFAULT, fileToCover } from "../lib/coverImage";
import { COL } from "../config/constants";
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
  const [coverBusy, setCoverBusy] = useState(false);
  const [editor, setEditor] = useState(null); // editor de portada abierto: { cover, pos, x, zoom, ar }
  const fileRef = useRef(null);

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

  // Portada (solo el coordinador). Agregar: se elige la foto y se abre el editor para ajustarla y ver
  // cómo queda; cambiar o ajustar: el mismo editor con la foto actual. Nada se guarda hasta "Guardar".
  const chooseCover = () => fileRef.current?.click();
  const onCoverFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir la misma foto
    if (!file) return;
    setCoverBusy(true);
    try {
      const data = await fileToCover(file);
      setEditor({ cover: data, ...COVER_DEFAULT });
    } catch (err) {
      toast(err?.message || "No se pudo usar esa imagen");
    } finally {
      setCoverBusy(false);
    }
  };
  const openEditor = () =>
    setEditor({
      cover: cat.cover,
      pos: typeof cat.coverPos === "number" ? cat.coverPos : COVER_DEFAULT.pos,
      x: typeof cat.coverX === "number" ? cat.coverX : COVER_DEFAULT.x,
      zoom:
        typeof cat.coverZoom === "number" ? cat.coverZoom : COVER_DEFAULT.zoom,
      ar: cat.coverAr,
      cardCover: cat.cardCover || "",
      cardFrame: cat.cardFrame || null,
    });
  const saveCover = async (data) => {
    setCoverBusy(true);
    try {
      await update(COL.categories, cat.id, data);
      toast(cat.cover ? "Portada actualizada" : "Portada agregada");
      setEditor(null);
    } catch {
      toast("No se pudo guardar la portada");
    } finally {
      setCoverBusy(false);
    }
  };
  const removeCover = async () => {
    if (
      !(await ask({
        title: "¿Quitar la portada?",
        message: `“${cat.name}” volverá a verse como antes, sin imagen. Los cantos no se tocan.`,
        confirmLabel: "Quitar",
      }))
    )
      return;
    setCoverBusy(true);
    try {
      await update(COL.categories, cat.id, {
        cover: "",
        cardCover: "",
        cardFrame: null,
      });
      toast("Portada eliminada");
    } catch {
      toast("No se pudo quitar la portada");
    } finally {
      setCoverBusy(false);
    }
  };

  // Datos de la categoría: en la portada van como cápsulas; en el encabezado normal, como texto
  const chips = other
    ? [`${all.length} cantos`]
    : [`${all.length} cantos`, `${subs.length} subcarpetas`];
  const subtitle = chips.join(" · ");

  const content = (
    <>
      {isAdmin && (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={onCoverFile}
        />
      )}

      {/* Editor de portada: ajustar la foto con vista previa */}
      {isAdmin && editor && (
        <CoverEditor
          initial={editor}
          name={cat.name}
          color={cat.color}
          chips={chips}
          saving={coverBusy}
          onSave={saveCover}
          onCancel={() => setEditor(null)}
        />
      )}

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
    </>
  );

  // Con portada: la foto arriba (con el nombre y los datos en cápsulas) y, arriba a la derecha,
  // las cápsulas de ajustar / quitar. Sin portada: el encabezado de siempre y, en ese mismo lugar
  // (arriba a la derecha), la cápsula "Portada"; ajustar y quitar no existen todavía.
  if (cat.cover)
    return (
      <>
        <CoverHero
          cover={cat.cover}
          pos={typeof cat.coverPos === "number" ? cat.coverPos : 50}
          x={typeof cat.coverX === "number" ? cat.coverX : 50}
          zoom={typeof cat.coverZoom === "number" ? cat.coverZoom : 1}
          ar={cat.coverAr}
          color={cat.color}
          title={cat.name}
          chips={chips}
          onEdit={isAdmin ? openEditor : undefined}
          onRemove={isAdmin ? removeCover : undefined}
          busy={coverBusy}
        />
        <main>{content}</main>
      </>
    );

  return (
    <Page
      title={cat.name}
      subtitle={subtitle}
      back
      color={cat.color}
      action={
        isAdmin ? (
          <CoverAddButton onClick={chooseCover} busy={coverBusy && !editor} />
        ) : undefined
      }
    >
      {content}
    </Page>
  );
}
