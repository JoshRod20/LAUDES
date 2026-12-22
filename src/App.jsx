import { useEffect } from "react";
import { AuthProvider } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import { ToastProvider } from "./context/ToastContext";
import { PrintProvider } from "./context/PrintContext";
import UpdatePrompt from "./components/ui/UpdatePrompt";
import AppRoutes from "./routes/AppRoutes";
import useKeepAwake from "./hooks/useKeepAwake";
import { syncPush } from "./lib/push";

export default function App() {
  useKeepAwake(); // la pantalla no se apaga mientras la app está abierta
  useEffect(syncPush, []); // mantiene al día la suscripción a notificaciones
  return (
    <AuthProvider>
      <DataProvider>
        <ToastProvider>
          <UpdatePrompt />
          <PrintProvider>
            <AppRoutes />
          </PrintProvider>
        </ToastProvider>
      </DataProvider>
    </AuthProvider>
  );
}
