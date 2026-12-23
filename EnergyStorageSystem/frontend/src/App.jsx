import { Routes, Route } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Units from "./pages/Units";
import Reservations from "./pages/Reservations";
import Issues from "./pages/Issues";
import Maintenance from "./pages/Maintenance";
import Monitoring from "./pages/Monitoring";
import Users from "./pages/Users";

function PlaceholderPage({ title }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      <p className="mt-2 text-slate-400">
        This section is under development.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="units" element={<Units />} />
        <Route path="reservations" element={<Reservations />} />
        <Route path="/issues" element={<Issues/>} />
        <Route path="/maintenance" element={<Maintenance />} />
        <Route path="/monitoring" element={<Monitoring />} />
        <Route path="/users" element={<Users />} />
      </Route>
    </Routes>
  );
}
