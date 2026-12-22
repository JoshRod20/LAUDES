import { useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import { COL } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import usePushNotify from "../../hooks/usePushNotify";
import { create, update } from "../../services/firestore";

/** Crea un aviso nuevo o edita uno existente (/admin/aviso/:noticeId/editar). */
export default function NoticeFormPage() {
  const { noticeId } = useParams();
  const { notices, loading } = useData();
  const notice = notices.find((n) => n.id === noticeId);
  if (noticeId && !notice)
    return (
      <Page title="Editar aviso" back>
        <p className="mu">
          {loading ? "Cargando…" : "Este aviso ya no existe."}
        </p>
      </Page>
    );
  return <NoticeForm key={noticeId || "nuevo"} notice={notice} />;
}

function NoticeForm({ notice }) {
  const toast = useToast(),
    nav = useNavigate();
  const pushNotify = usePushNotify();
  const {
    values: v,
    bind,
    set,
  } = useForm({
    title: notice?.title || "",
    message: notice?.message || "",
    pinned: !!notice?.pinned,
    notify: true,
  });
  const submit = async (e) => {
    e.preventDefault();
    if (!v.title.trim() || !v.message.trim())
      return toast("Escribe el título y el mensaje");
    const data = {
      title: v.title.trim(),
      message: v.message.trim(),
      pinned: v.pinned,
    };
    try {
      let id = notice?.id;
      if (id) await update(COL.notices, id, { ...data, updatedAt: Date.now() });
      else id = (await create(COL.notices, data)).id;
      toast(notice ? "Aviso actualizado" : "Aviso publicado");
      if (v.notify) pushNotify("notice", id);
      nav(-1);
    } catch {
      toast("No se pudo guardar");
    }
  };
  return (
    <Page title={notice ? "Editar aviso" : "Nuevo aviso"} back>
      <form onSubmit={submit}>
        <Field label="Título" maxLength={60} {...bind("title")} />
        <Field
          label="Mensaje"
          as="textarea"
          style={{ fontFamily: "inherit" }}
          {...bind("message")}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={v.pinned}
            onChange={(e) => set("pinned", e.target.checked)}
          />{" "}
          Fijar arriba
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={v.notify}
            onChange={(e) => set("notify", e.target.checked)}
          />{" "}
          Enviar notificación al coro
        </label>
        <Button type="submit">
          {notice ? "Guardar cambios" : "Publicar aviso"}
        </Button>
      </form>
    </Page>
  );
}
