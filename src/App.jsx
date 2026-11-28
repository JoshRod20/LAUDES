import { AuthProvider } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import { ToastProvider } from "./context/ToastContext";
import { PrintProvider } from "./context/PrintContext";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <AuthProvider><DataProvider><ToastProvider><PrintProvider>
      <AppRoutes />
    </PrintProvider></ToastProvider></DataProvider></AuthProvider>
  );
}
