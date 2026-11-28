import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Solo deja pasar a coordinadores; los demás van al login con la ruta de origen. */
export default function ProtectedRoute() {
  const { isAdmin, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <main><div className="empty">Cargando…</div></main>;
  return isAdmin ? <Outlet /> : <Navigate to="/coordinador" state={{ from: loc }} replace />;
}
