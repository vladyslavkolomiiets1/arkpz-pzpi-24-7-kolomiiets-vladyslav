import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Battery,
  CalendarDays,
  ArrowLeftRight,
  Wrench,
  Activity,
  Users,
  Zap,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Units", path: "/units", icon: Battery },
  { name: "Reservations", path: "/reservations", icon: CalendarDays },
  { name: "Issues & Returns", path: "/issues", icon: ArrowLeftRight },
  { name: "Maintenance", path: "/maintenance", icon: Wrench },
  { name: "Monitoring", path: "/monitoring", icon: Activity },
  { name: "Users", path: "/users", icon: Users },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-slate-800 bg-slate-950">
      <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
          <Zap size={23} className="text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-white">
            Energy Storage
          </h1>
          <p className="text-xs text-slate-500">Management System</p>
        </div>
      </div>

      <div className="px-4 pt-7">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Main menu
        </p>

        <nav className="space-y-1">
          {navigation.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600/15 text-blue-400"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              {name}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto border-t border-slate-800 p-5">
        <p className="text-xs text-slate-500">Energy Storage System</p>
        <p className="mt-1 text-xs text-slate-600">Version 1.0.0</p>
      </div>
    </aside>
  );
}
