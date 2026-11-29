import { AuthProvider } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import { ToastProvider } from "./context/ToastContext";
import { PrintProvider } from "./context/PrintContext";
import UpdatePrompt from "./components/ui/UpdatePrompt";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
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
