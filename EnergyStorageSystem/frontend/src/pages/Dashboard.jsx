import { useEffect, useState } from "react";
import {
  Activity,
  Battery,
  BatteryCharging,
  CalendarDays,
  Users,
  RefreshCw,
  Thermometer,
  Zap,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import api from "../services/api";

const toArray = (data) => {
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
};

const formatTime = (value) => {
  if (!value) return "Немає даних";

  return new Date(value).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="rounded-lg bg-blue-500/10 p-2">
          <Icon size={21} className="text-blue-400" />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-white">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function ChartCard({ title, data, dataKey, color, unit }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
      <h3 className="mb-5 font-semibold text-white">{title}</h3>

      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-slate-500">
          Немає даних для графіка
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
            <XAxis
              dataKey="time"
              stroke="#64748b"
              tick={{ fontSize: 11 }}
            />
            <YAxis
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              unit={unit}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#020617",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value) => [`${value}${unit}`, title]}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState({
    units: [],
    users: [],
    reservations: [],
    issues: [],
    maintenance: [],
    telemetry: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        api.getUnits(),
        api.getUsers(),
        api.getReservations(),
        api.getIssues(),
        api.getMaintenance(),
        api.getTelemetry(),
      ]);

      setData({
        units: toArray(results[0]),
        users: toArray(results[1]),
        reservations: toArray(results[2]),
        issues: toArray(results[3]),
        maintenance: toArray(results[4]),
        telemetry: toArray(results[5]),
      });
    } catch (err) {
      setError(err.message || "Не вдалося завантажити дані");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const availableUnits = data.units.filter(
    (unit) => unit.status === "AVAILABLE"
  ).length;

  const activeReservations = data.reservations.filter(
    (reservation) =>
      ["PENDING", "APPROVED"].includes(reservation.status)
  ).length;

  const issuedUnits = data.units.filter(
    (unit) => unit.status === "ISSUED"
  ).length;

  const sortedTelemetry = [...data.telemetry]
    .sort(
      (a, b) =>
        new Date(a.recordedAt) - new Date(b.recordedAt)
    )
    .map((item) => ({
      ...item,
      time: new Date(item.recordedAt).toLocaleTimeString("uk-UA", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    }));

  const latestTelemetry = data.telemetry.reduce((latest, item) => {
    if (!latest) return item;

    return new Date(item.recordedAt) > new Date(latest.recordedAt)
      ? item
      : latest;
  }, null);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            System Overview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Загальний стан системи диспетчеризації накопичувачів
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Оновити дані
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          Помилка завантаження: {error}
          <p className="mt-1 text-xs text-red-300/70">
            Перевір підключення до Backend та доступність Render.
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center text-slate-400">
          Завантаження даних із сервера...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Усього накопичувачів"
              value={data.units.length}
              description="Зареєстроване обладнання"
              icon={Battery}
            />

            <StatCard
              title="Доступні"
              value={availableUnits}
              description="Готові до резервування"
              icon={BatteryCharging}
            />

            <StatCard
              title="Активні бронювання"
              value={activeReservations}
              description="Очікують або отримали підтвердження"
              icon={CalendarDays}
            />

            <StatCard
              title="Користувачі"
              value={data.users.length}
              description="Зареєстровані користувачі"
              icon={Users}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
              <div className="flex items-center gap-2 text-slate-400">
                <Activity size={19} className="text-blue-400" />
                <span className="text-sm">Видано обладнання</span>
              </div>
              <p className="mt-3 text-3xl font-bold text-white">
                {issuedUnits}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
              <div className="flex items-center gap-2 text-slate-400">
                <Thermometer size={19} className="text-orange-400" />
                <span className="text-sm">Остання температура</span>
              </div>
              <p className="mt-3 text-3xl font-bold text-white">
                {latestTelemetry
                  ? `${latestTelemetry.temperatureC} °C`
                  : "—"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
              <div className="flex items-center gap-2 text-slate-400">
                <Zap size={19} className="text-yellow-400" />
                <span className="text-sm">Остання напруга</span>
              </div>
              <p className="mt-3 text-3xl font-bold text-white">
                {latestTelemetry
                  ? `${latestTelemetry.voltageV} V`
                  : "—"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard
              title="Температура накопичувача"
              data={sortedTelemetry}
              dataKey="temperatureC"
              color="#f97316"
              unit=" °C"
            />

            <ChartCard
              title="Напруга накопичувача"
              data={sortedTelemetry}
              dataKey="voltageV"
              color="#3b82f6"
              unit=" V"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
            <h3 className="font-semibold text-white">
              Останні вимірювання IoT
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Час останнього отриманого вимірювання:{" "}
              {formatTime(latestTelemetry?.recordedAt)}
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="px-3 py-3">Час</th>
                    <th className="px-3 py-3">Накопичувач</th>
                    <th className="px-3 py-3">Температура</th>
                    <th className="px-3 py-3">Напруга</th>
                  </tr>
                </thead>

                <tbody>
                  {data.telemetry.slice(0, 5).map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-slate-800/70 text-slate-300"
                    >
                      <td className="px-3 py-3">
                        {formatTime(item.recordedAt)}
                      </td>
                      <td className="px-3 py-3">
                        {item.unit?.inventoryCode || `ID ${item.unitId}`}
                      </td>
                      <td className="px-3 py-3">
                        {item.temperatureC} °C
                      </td>
                      <td className="px-3 py-3">
                        {item.voltageV} V
                      </td>
                    </tr>
                  ))}

                  {data.telemetry.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-3 py-6 text-center text-slate-500">
                        Вимірювання відсутні
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
