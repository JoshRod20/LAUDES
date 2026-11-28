import { useLocation, useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import NotFound from "../../components/layout/NotFound";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import { COL, LITURGICAL } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import { isOther, OTHER_COLOR } from "../../lib/category";
import { newId } from "../../lib/id";
import { create, update } from "../../services/firestore";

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

  const submit = async (e) => {
    e.preventDefault();
    const name = values.name.trim();
    if (!name) return toast("Escribe el nombre");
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
            ? { name }
            : { name, color, season: tiempo ? tiempo.id : cat.season || "" },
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
              }
            : {
                name,
                kind: "lit",
                color,
                season: tiempo.id,
                order: Date.now(),
                subs: [],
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
            <Field
              label="Color (tiempo litúrgico)"
              as="select"
              {...bind("season")}
            >
              {legacy && <option value="">Color actual</option>}
              {LITURGICAL.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label} · {l.name}
                </option>
              ))}
            </Field>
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
        <Button type="submit">{editing ? "Guardar cambios" : "Guardar"}</Button>
      </form>
    </Page>
  );
}
