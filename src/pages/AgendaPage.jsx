import { momentLabel } from "../config/constants";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Page from "../components/layout/Page";
import NotFound from "../components/layout/NotFound";
import SortableMoments from "../components/agenda/SortableMoments";
import SortableSongs from "../components/agenda/SortableSongs";
import ShareSheet from "../components/agenda/ShareSheet";
import ActionBar from "../components/ui/ActionBar";
import Empty from "../components/ui/Empty";
import { AGENDA_TYPES, COL, PART_LABEL } from "../config/constants";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { usePrint } from "../context/PrintContext";
import { useToast, useConfirm } from "../context/ToastContext";
import {
  itemPart,
  momentsOf,
  momentsOfPart,
  partsOf,
  playlistOf,
  reorderGroup,
  reorderMoments,
  shownMoment,
} from "../lib/agenda";
import { agendaWhen, isFuture } from "../lib/dates";
import { capoOf } from "../lib/music";
import { remove, update } from "../services/firestore";

export default function AgendaPage() {
  const { agendaId } = useParams();
  const { getAgenda, getSong, loading } = useData();
  const { isAdmin } = useAuth();
  const print = usePrint(),
    toast = useToast(),
    ask = useConfirm(),
    nav = useNavigate();
  const [shareOpen, setShareOpen] = useState(false);
  const a = getAgenda(agendaId);
  if (!a) return <NotFound loading={loading} />;
  const parts = partsOf(a);
  const items = (a.items || [])
    .map((it, ix) => ({
      ...it,
      ix,
      part: itemPart(a, it),
      moment: shownMoment(a, it), // "Aleluya/Meditación" de agendas antiguas → "Aleluya"
      song: getSong(it.songId),
    }))
    .filter((i) => i.song);

  /** Quita un canto de la agenda (sigue en el cancionero), pidiendo confirmación. */
  const removeItem = async (ix) => {
    const it = items.find((i) => i.ix === ix);
    if (
      !(await ask({
        title: "¿Quitar este canto de la agenda?",
        message: it
          ? `“${it.song.title}” se quita de esta agenda. Sigue en el cancionero.`
          : "Sigue en el cancionero.",
        confirmLabel: "Quitar",
      }))
    )
      return;
    update(COL.agendas, a.id, {
      items: a.items.filter((_, n) => n !== ix),
    }).catch(() => toast("No se pudo quitar"));
  };
  const reorder = (ixs) =>
    update(COL.agendas, a.id, { items: reorderGroup(a.items, ixs) }).catch(
      (e) => {
        toast("No se pudo guardar el orden");
        throw e;
      },
    );

  /** Un grupo de cantos que se puede ordenar (un momento de la misa o una parte completa). */
  const group = (list, id) => (
    <SortableSongs
      key={id}
      items={list}
      canEdit={isAdmin}
      agendaId={a.id}
      onRemove={removeItem}
      onReorder={reorder}
    />
  );
  const moments = momentsOf(a);
  const saveMoments = (names) =>
    update(COL.agendas, a.id, {
      momentOrder: reorderMoments(moments, names),
    }).catch((e) => {
      toast("No se pudo guardar el orden");
      throw e;
    });
  /** Una parte: la misa se agrupa por momento (cada momento se mueve completo con su título); adoración y animación van en lista. */
  const byMoment = (list, part) => {
    const options = momentsOfPart(part, a);
    if (!options) return group(list, part);
    // La adoración con estructura tiene un orden fijo; en la misa se puede acomodar
    const sections = (part === "mis" ? moments : options)
      .map((m) => ({ id: m, title: momentLabel(m), l: list.filter((i) => i.moment === m) }))
      .filter((x) => x.l.length)
      .map((x) => ({
        id: x.id,
        title: x.title,
        body: group(x.l, `${part}-${x.id}`),
      }));
    return (
      <SortableMoments
        key={`${part}-momentos`}
        sections={sections}
        canEdit={isAdmin && part === "mis"}
        onReorder={saveMoments}
      />
    );
  };
  // Agenda mixta: cada parte (agenda normal, adoración, animación) se mueve completa con su título y sus cantos.
  const saveParts = (names) =>
    update(COL.agendas, a.id, { parts: reorderMoments(parts, names) }).catch(
      (e) => {
        toast("No se pudo guardar el orden");
        throw e;
      },
    );
  const partSections = parts
    .map((p) => ({
      id: p,
      title: PART_LABEL[p],
      strong: true,
      l: items.filter((i) => i.part === p),
    }))
    .filter((x) => x.l.length)
    .map((x) => ({
      id: x.id,
      title: x.title,
      strong: true,
      body: byMoment(x.l, x.id),
    }));
  const grouped =
    a.type !== "mix" ? (
      byMoment(items, a.type)
    ) : (
      <SortableMoments
        key="partes"
        sections={partSections}
        canEdit={isAdmin}
        onReorder={saveParts}
      />
    );
  const pdf = () =>
    print(
      playlistOf(a, getSong).map((i) => ({
        song: i.song,
        key: i.key,
        capo: capoOf(i.song, i.capo),
      })),
    );
  const del = async () => {
    if (
      !(await ask({
        title: "¿Eliminar esta agenda?",
        message: "Esta acción no se puede deshacer.",
        confirmLabel: "Eliminar",
      }))
    )
      return;
    try {
      await remove(COL.agendas, a.id);
      toast("Agenda eliminada");
      nav("/", { replace: true });
    } catch {
      toast("No se pudo eliminar");
    }
  };
  const archive = async () => {
    if (
      !(await ask({
        title: "¿Pasar esta agenda al historial?",
        message:
          "Dejará de mostrarse en las agendas activas. Puedes regresarla desde el historial.",
        confirmLabel: "Pasar",
        danger: false,
      }))
    )
      return;
    try {
      await update(COL.agendas, a.id, {
        archivedAt: Date.now(),
        restoredAt: null,
      });
      toast("Agenda pasada al historial", "success");
      nav("/", { replace: true });
    } catch {
      toast("No se pudo pasar al historial");
    }
  };
  return (
    <Page
      title={a.title}
      subtitle={agendaWhen(a)}
      back
      color={
        AGENDA_TYPES[a.type]?.color === "var(--acc)"
          ? undefined
          : AGENDA_TYPES[a.type]?.color
      }
    >
      {isAdmin && items.length > 1 && (
        <p className="mu hint">
          Arrastra el asa ≡ de un título para mover esa parte o ese momento
          completo con sus cantos, o el asa de un canto para ordenarlo dentro de
          su grupo. Con el lápiz cambias el canto, su momento o su tono.
        </p>
      )}
      {items.length ? (
        grouped
      ) : (
        <Empty>
          La agenda está vacía.{isAdmin && " Agrega cantos del cancionero."}
        </Empty>
      )}
      <ActionBar
        grid={isAdmin}
        items={[
          ...(isAdmin
            ? [
                {
                  icon: "song",
                  label: "Agregar canto",
                  full: "Agregar canto del cancionero",
                  to: `/admin/agenda/${a.id}/cantos`,
                },
                {
                  icon: "edit",
                  label: "Editar agenda",
                  full: "Editar datos de la agenda",
                  to: `/admin/agenda/${a.id}/editar`,
                },
              ]
            : []),
          ...(items.length
            ? [
                {
                  icon: "pdf",
                  label: "Descargar PDF",
                  full: "Descargar PDF de la agenda",
                  onClick: pdf,
                },
                {
                  icon: "share",
                  label: "Compartir",
                  full: "Compartir agenda",
                  onClick: () => setShareOpen(true),
                },
              ]
            : []),
          ...(isAdmin && isFuture(a)
            ? [
                {
                  icon: "archive",
                  label: "Al historial",
                  full: "Pasar agenda al historial",
                  onClick: archive,
                },
              ]
            : []),
          ...(isAdmin
            ? [
                {
                  icon: "del",
                  label: "Eliminar",
                  full: "Eliminar agenda",
                  onClick: del,
                  danger: true,
                },
              ]
            : []),
        ]}
      />
      {shareOpen && (
        <ShareSheet agenda={a} onClose={() => setShareOpen(false)} />
      )}
    </Page>
  );
}