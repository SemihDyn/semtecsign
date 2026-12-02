import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";

const navItems = [
  { to: "/screens", label: "Ekranlar", icon: "🖥️" },
  { to: "/video-walls", label: "Video Wall", icon: "🧱" },
  { to: "/media", label: "Medya", icon: "🖼️" },
  { to: "/playlists", label: "Playlistler", icon: "📋" },
  { to: "/schedules", label: "Zamanlama", icon: "🗓️" },
  { to: "/users", label: "Kullanıcılar", icon: "👥" },
];

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full min-h-screen">
      <aside className="flex w-60 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">S</div>
          <span className="text-base font-semibold text-slate-900">semtecsign</span>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-3">
          <div className="mb-2 min-w-0 px-2 text-xs text-slate-500">
            <div className="truncate font-medium text-slate-700">{user?.name}</div>
            <div className="truncate">{user?.email}</div>
            <div className="mt-0.5 uppercase tracking-wide">{user?.role}</div>
          </div>
          <button onClick={logout} className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100">
            Çıkış yap
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-slate-50 p-8">
        <Outlet />
      </main>
    </div>
  );
}
