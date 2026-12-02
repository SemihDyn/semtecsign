import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./lib/auth";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/Login";
import { RegisterPage } from "./pages/Register";
import { ScreensPage } from "./pages/Screens";
import { VideoWallsPage } from "./pages/VideoWalls";
import { MediaPage } from "./pages/Media";
import { PlaylistsPage } from "./pages/Playlists";
import { SchedulesPage } from "./pages/Schedules";
import { UsersPage } from "./pages/Users";

function ProtectedArea() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedArea />}>
        <Route path="/" element={<Navigate to="/screens" replace />} />
        <Route path="/screens" element={<ScreensPage />} />
        <Route path="/video-walls" element={<VideoWallsPage />} />
        <Route path="/media" element={<MediaPage />} />
        <Route path="/playlists" element={<PlaylistsPage />} />
        <Route path="/schedules" element={<SchedulesPage />} />
        <Route path="/users" element={<UsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
