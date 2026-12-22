import { useNavigate } from "react-router-dom";
import Page from "../../components/layout/Page";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import { COL } from "../../config/constants";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import usePushNotify from "../../hooks/usePushNotify";
import { create } from "../../services/firestore";

export default function NoticeFormPage() {
  const toast = useToast(),
    nav = useNavigate();
  const pushNotify = usePushNotify();
  const {
    values: v,
    bind,
    set,
  } = useForm({ title: "", message: "", notify: true });
  const submit = async (e) => {
    e.preventDefault();
    if (!v.title.trim() || !v.message.trim())
      return toast("Escribe el título y el mensaje");
    try {
      const ref = await create(COL.notices, {
        title: v.title.trim(),
        message: v.message.trim(),
      });
      toast("Aviso publicado");
      if (v.notify) pushNotify("notice", ref.id);
      nav(-1);
    } catch {
      toast("No se pudo guardar");
    }
  };
  return (
    <Page title="Nuevo aviso" back>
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
            checked={v.notify}
            onChange={(e) => set("notify", e.target.checked)}
          />{" "}
          Enviar notificación al coro
        </label>
        <Button type="submit">Publicar aviso</Button>
      </form>
    </Page>
  );
}
