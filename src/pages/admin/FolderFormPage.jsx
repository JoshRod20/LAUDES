import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import NotFound from "../../components/layout/NotFound";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import ListCard from "../../components/ui/ListCard";
import CoverEditor from "../../components/music/CoverEditor";
import { COL, LITURGICAL } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import { isOther, OTHER_COLOR } from "../../lib/category";
import { cardOf, COVER_DEFAULT, fileToCover } from "../../lib/coverImage";
import { newId } from "../../lib/id";
import { create, update } from "../../services/firestore";
import SelectSheet from "../../components/ui/SelectSheet";

/**
 * Formulario de carpetas. El modo se deduce de la URL:
 *  newCat  → nueva categoría          (/admin/categoria/nueva)
 *  newSub  → nueva subcarpeta         (/admin/categoria/:catId/subcarpeta/nueva)
 *  editCat → editar categoría         (/admin/categoria/:catId/editar)
 *  editSub → editar subcarpeta        (/admin/categoria/:catId/subcarpeta/:subId/editar)
 */
export default function FolderFormPage() {
  const { catId, subId } = useParams();
  const { pathname } = useLocation();
  const mode = subId
    ? "editSub"
    : catId
      ? pathname.endsWith("/editar")
        ? "editCat"
        : "newSub"
      : "newCat";
  const { getCategory, loading } = useData();
  const cat = catId ? getCategory(catId) : null;
  const sub = subId ? cat?.subs?.find((b) => b.id === subId) : null;
  if ((catId && !cat) || (subId && !sub)) return <NotFound loading={loading} />;
  return (
    <FolderForm
      key={`${mode}-${catId}-${subId}`}
      mode={mode}
      cat={cat}
      sub={sub}
    />
  );
}

function FolderForm({ mode, cat, sub }) {
  const toast = useToast(),
    nav = useNavigate();
  const { songs } = useData();
  const isSub = mode === "newSub" || mode === "editSub";
  const editing = mode === "editCat" || mode === "editSub";

  // Categorías antiguas con un color que no es de un tiempo litúrgico: se conserva si no se cambia.
  const match =
    mode === "editCat" &&
    (LITURGICAL.find((l) => l.id === cat.season) ||
      LITURGICAL.find(
        (l) => l.color.toLowerCase() === (cat.color || "").toLowerCase(),
      ));
  const legacy = mode === "editCat" && !match;
  const { values, bind } = useForm({
    name: mode === "editSub" ? sub.name : mode === "editCat" ? cat.name : "",
    kind: "lit",
    season: mode === "editCat" ? (match ? match.id : "") : LITURGICAL[0].id,
  });
  const other =
    mode === "editCat"
      ? isOther(cat)
      : mode === "newCat" && values.kind === "other"; // "Otras categorías"
  const tiempo = LITURGICAL.find((l) => l.id === values.season);
  const color = tiempo ? tiempo.color : cat?.color;

  // Portada (opcional): sin imagen la categoría conserva su diseño de siempre.
  // La foto se elige y se ajusta en el editor (con vista previa); aquí solo se guarda el resultado.
  const num = (v, d) => (typeof v === "number" ? v : d);
  const [cv, setCv] = useState(() =>
    mode === "editCat" && cat.cover
      ? {
          cover: cat.cover,
          pos: num(cat.coverPos, COVER_DEFAULT.pos),
          x: num(cat.coverX, COVER_DEFAULT.x),
          zoom: num(cat.coverZoom, COVER_DEFAULT.zoom),
          ar: cat.coverAr,
          cardCover: cat.cardCover || "",
          cardFrame: cat.cardFrame || null,
        }
      : null,
  );
  const [editor, setEditor] = useState(null); // editor abierto: misma forma que `cv`
  const [reading, setReading] = useState(false);
  const pickCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir la misma foto
    if (!file) return;
    setReading(true);
    try {
      const data = await fileToCover(file);
      // Si la tarjeta tiene imagen propia, se conserva al cambiar la portada
      setEditor({
        cover: data,
        ...COVER_DEFAULT,
        cardCover: cv?.cardCover || "",
        cardFrame: cv?.cardCover ? cv.cardFrame : null,
      });
    } catch (err) {
      toast(err?.message || "No se pudo usar esa imagen");
    } finally {
      setReading(false);
    }
  };
  const onEditorSave = (d) => {
    setCv({
      cover: d.cover,
      pos: d.coverPos,
      x: d.coverX,
      zoom: d.coverZoom,
      ar: d.coverAr,
      cardCover: d.cardCover,
      cardFrame: d.cardFrame,
    });
    setEditor(null);
  };
  const count = cat ? songs.filter((s) => s.categoryId === cat.id).length : 0;
  const chips = [`${count} cantos`];

  const submit = async (e) => {
    e.preventDefault();
    const name = values.name.trim();
    if (!name) return toast("Escribe el nombre");
    if (reading) return toast("Espera a que termine de cargar la imagen");
    const coverData = cv
      ? {
          cover: cv.cover,
          coverPos: cv.pos,
          coverX: cv.x,
          coverZoom: cv.zoom,
          ...(cv.ar ? { coverAr: cv.ar } : null),
          cardCover: cv.cardCover || "",
          cardFrame: cv.cardFrame || null,
        }
      : { cover: "", cardCover: "", cardFrame: null };
    try {
      if (mode === "newSub")
        await update(COL.categories, cat.id, {
          subs: [...(cat.subs || []), { id: newId(), name }],
        });
      else if (mode === "editSub")
        await update(COL.categories, cat.id, {
          subs: cat.subs.map((b) => (b.id === sub.id ? { ...b, name } : b)),
        });
      else if (mode === "editCat")
        await update(
          COL.categories,
          cat.id,
          other
            ? { name, ...coverData }
            : {
                name,
                color,
                season: tiempo ? tiempo.id : cat.season || "",
                ...coverData,
              },
        );
      else
        await create(
          COL.categories,
          other
            ? {
                name,
                kind: "other",
                color: OTHER_COLOR,
                season: "",
                order: Date.now(),
                subs: [],
                ...(cv ? coverData : {}),
              }
            : {
                name,
                kind: "lit",
                color,
                season: tiempo.id,
                order: Date.now(),
                subs: [],
                ...(cv ? coverData : {}),
              },
        );
      toast(
        {
          newCat: "Categoría creada",
          newSub: "Subcarpeta creada",
          editCat: "Categoría actualizada",
          editSub: "Subcarpeta actualizada",
        }[mode],
      );
      nav(-1);
    } catch (err) {
      console.error("Error al guardar carpeta:", err);
      toast(
        "No se pudo guardar: " +
          (err?.code || err?.message || "error desconocido"),
      );
    }
  };

  const title = {
    newCat: "Nueva categoría",
    newSub: "Nueva subcarpeta",
    editCat: "Editar categoría",
    editSub: "Editar subcarpeta",
  }[mode];
  return (
    <Page title={title} subtitle={isSub ? cat.name : undefined} back>
      <form onSubmit={submit}>
        <Field label="Nombre" maxLength={40} {...bind("name")} />
        {mode === "newCat" && (
          <>
            <Field label="Tipo de categoría" as="select" {...bind("kind")}>
              <option value="lit">Tiempo litúrgico (con subcarpetas)</option>
              <option value="other">Otras categorías (cantos directos)</option>
            </Field>
            {other && (
              <p className="mu hint">
                Guarda los cantos directamente en la carpeta, sin subcarpetas.
              </p>
            )}
          </>
        )}
        {!isSub && !other && (
          <>
            <SelectSheet
              label="Color (tiempo litúrgico)"
              {...bind("season")}
            >
              {legacy && <option value="">Color actual</option>}
              {LITURGICAL.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label} · {l.name}
                </option>
              ))}
            </SelectSheet>
            <p className="mu hint">
              <span
                className="dot"
                style={{
                  background: color,
                  display: "inline-block",
                  marginRight: 8,
                  verticalAlign: "middle",
                }}
              />
              {tiempo ? tiempo.name : "Color actual"}
            </p>
          </>
        )}
        {!isSub && (
          <div
            className="cvr-field"
            style={{ "--cc": other ? OTHER_COLOR : color }}
          >
            <span className="lbl">Portada (opcional)</span>
            {cv ? (
              <div className="cvr-card" aria-label="Vista previa de la tarjeta">
                <ListCard
                  dot={other ? OTHER_COLOR : color}
                  title={values.name.trim() || "Nombre de la categoría"}
                  badge={chips[0]}
                  {...cardOf({
                    cover: cv.cover,
                    coverPos: cv.pos,
                    coverX: cv.x,
                    coverZoom: cv.zoom,
                    cardCover: cv.cardCover,
                    cardFrame: cv.cardFrame,
                  })}
                />
              </div>
            ) : (
              <div className="cvr-prev">
                <span className="none">
                  Sin portada: la categoría se ve como siempre
                </span>
              </div>
            )}
            <div className="cvr-act">
              {cv && (
                <button
                  type="button"
                  className="pick"
                  onClick={() => setEditor(cv)}
                >
                  Ajustar portada
                </button>
              )}
              {cv && (
                <button
                  type="button"
                  className="pick"
                  onClick={() => setEditor({ ...cv, start: "card" })}
                >
                  Editar tarjeta
                </button>
              )}
              <label className={cv ? "drop" : "pick"} aria-disabled={reading}>
                {reading
                  ? "Preparando imagen…"
                  : cv
                    ? "Cambiar imagen"
                    : "Elegir imagen"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={pickCover}
                  disabled={reading}
                  hidden
                />
              </label>
              {cv && (
                <button
                  type="button"
                  className="drop"
                  onClick={() => setCv(null)}
                >
                  Quitar
                </button>
              )}
            </div>
            <p className="mu hint">
              La portada (dentro de la carpeta) y la tarjeta (en el cancionero)
              se ajustan por separado, y la tarjeta puede tener otra imagen.
            </p>
          </div>
        )}
        {editor && (
          <CoverEditor
            initial={editor}
            start={editor.start}
            name={values.name}
            color={other ? OTHER_COLOR : color}
            chips={chips}
            onSave={onEditorSave}
            onCancel={() => setEditor(null)}
          />
        )}
        <Button type="submit" disabled={reading}>
          {editing ? "Guardar cambios" : "Guardar"}
        </Button>
      </form>
    </Page>
  );
}