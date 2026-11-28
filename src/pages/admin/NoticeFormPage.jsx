import { useNavigate } from "react-router-dom";
import Page from "../../components/layout/Page";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import { COL } from "../../config/constants";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import { create } from "../../services/firestore";

export default function NoticeFormPage() {
  const toast = useToast(), nav = useNavigate();
  const { values: v, bind } = useForm({ title: "", message: "" });
  const submit = async e => {
    e.preventDefault();
    if (!v.title.trim() || !v.message.trim()) return toast("Escribe el título y el mensaje");
    try { await create(COL.notices, { title: v.title.trim(), message: v.message.trim() }); toast("Aviso publicado"); nav(-1); } catch { toast("No se pudo guardar"); }
  };
  return (
    <Page title="Nuevo aviso" back>
      <form onSubmit={submit}>
        <Field label="Título" maxLength={60} {...bind("title")} />
        <Field label="Mensaje" as="textarea" style={{ fontFamily: "inherit" }} {...bind("message")} />
        <Button type="submit">Publicar aviso</Button>
      </form>
    </Page>
  );
}
