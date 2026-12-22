import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import ProtectedRoute from "./ProtectedRoute";
import HomePage from "../pages/HomePage";
import SongbookPage from "../pages/SongbookPage";
import CategoryPage from "../pages/CategoryPage";
import SubfolderPage from "../pages/SubfolderPage";
import SongPage from "../pages/SongPage";
import AgendaPage from "../pages/AgendaPage";
import HistoryPage from "../pages/HistoryPage";
import CalendarPage from "../pages/CalendarPage";
import SettingsPage from "../pages/SettingsPage";
import LoginPage from "../pages/admin/LoginPage";
import FolderFormPage from "../pages/admin/FolderFormPage";
import SongFormPage from "../pages/admin/SongFormPage";
import AgendaFormPage from "../pages/admin/AgendaFormPage";
import SongPickerPage from "../pages/admin/SongPickerPage";
import AgendaItemEditPage from "../pages/admin/AgendaItemEditPage";
import EventFormPage from "../pages/admin/EventFormPage";
import NoticeFormPage from "../pages/admin/NoticeFormPage";
import AddExistingPage from "../pages/admin/AddExistingPage";
import StatsPage from "../pages/admin/StatsPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/coordinador" element={<LoginPage />} />
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="cancionero" element={<SongbookPage />} />
        <Route path="cancionero/:catId" element={<CategoryPage />} />
        <Route path="cancionero/:catId/:subId" element={<SubfolderPage />} />
        <Route path="canto/:songId" element={<SongPage />} />
        <Route path="agenda/:agendaId" element={<AgendaPage />} />
        <Route path="historial" element={<HistoryPage />} />
        <Route path="calendario" element={<CalendarPage />} />
        <Route path="ajustes" element={<SettingsPage />} />
        <Route path="avisos" element={<Navigate to="/calendario" replace />} />
        <Route path="admin" element={<ProtectedRoute />}>
          <Route path="categoria/nueva" element={<FolderFormPage />} />
          <Route path="categoria/:catId/editar" element={<FolderFormPage />} />
          <Route path="agregar-existente" element={<AddExistingPage />} />
          <Route
            path="categoria/:catId/subcarpeta/nueva"
            element={<FolderFormPage />}
          />
          <Route
            path="categoria/:catId/subcarpeta/:subId/editar"
            element={<FolderFormPage />}
          />
          <Route path="canto/nuevo" element={<SongFormPage />} />
          <Route path="canto/:songId/editar" element={<SongFormPage />} />
          <Route path="agenda/nueva" element={<AgendaFormPage />} />
          <Route path="agenda/:agendaId/editar" element={<AgendaFormPage />} />
          <Route path="agenda/:agendaId/cantos" element={<SongPickerPage />} />
          <Route
            path="agenda/:agendaId/canto/:ix/editar"
            element={<AgendaItemEditPage />}
          />
          <Route path="evento/nuevo" element={<EventFormPage />} />
          <Route path="evento/:eventId/editar" element={<EventFormPage />} />
          <Route path="aviso/nuevo" element={<NoticeFormPage />} />
          <Route path="aviso/:noticeId/editar" element={<NoticeFormPage />} />
          <Route path="estadisticas" element={<StatsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
