import { Bell, CircleUserRound } from "lucide-react";
import { useLocation } from "react-router-dom";

const pageTitles = {
  "/": "Dashboard",
  "/units": "Energy Storage Units",
  "/reservations": "Reservations",
  "/issues": "Issues & Returns",
  "/maintenance": "Maintenance",
  "/monitoring": "IoT Monitoring",
  "/users": "Users",
};

export default function Header() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || "Energy Storage System";

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-800 bg-slate-950/80 px-8">
      <div>
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">
          Energy Storage Management System
        </p>
      </div>

      <div className="flex items-center gap-5">
        <button className="relative text-slate-400 transition hover:text-white">
          <Bell size={20} />
        </button>

        <div className="flex items-center gap-2 border-l border-slate-800 pl-5">
          <CircleUserRound size={23} className="text-slate-400" />
          <span className="text-sm text-slate-300">Administrator</span>
        </div>
      </div>
    </header>
  );
}
