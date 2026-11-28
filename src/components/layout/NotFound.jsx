import Page from "./Page";
import Empty from "../ui/Empty";

export default function NotFound({ loading }) {
  return <Page title={loading ? "Cargando…" : "No encontrado"} back>{!loading && <Empty>Este contenido no existe o fue eliminado.</Empty>}</Page>;
}
