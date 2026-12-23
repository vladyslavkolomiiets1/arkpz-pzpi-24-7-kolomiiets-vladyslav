import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Thermometer,
  Zap,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Search,
  Battery,
  Clock,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import api from "../services/api";

const toArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  return data ? [data] : [];
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const formatTime = (value) => {
  if (!value) return "";

  return new Date(value).toLocaleTimeString("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

// Порогові значення відповідають конфігурації IoT-клієнта.
const getTemperatureState = (value) => {
  if (value == null || !Number.isFinite(Number(value))) {
    return { label: "Немає даних", color: "text-gray-400" };
  }

  if (value >= 50) {
    return { label: "Критична", color: "text-red-400" };
  }

  if (value >= 40) {
    return { label: "Попередження", color: "text-amber-400" };
  }

  return { label: "Норма", color: "text-emerald-400" };
};

const getVoltageState = (value) => {
  if (value == null || !Number.isFinite(Number(value))) {
    return { label: "Немає даних", color: "text-gray-400" };
  }

  if (value < 190 || value > 250) {
    return { label: "Критична", color: "text-red-400" };
  }

  if (value < 210 || value > 230) {
    return { label: "Попередження", color: "text-amber-400" };
  }

  return { label: "Норма", color: "text-emerald-400" };
};

function MetricCard({ title, value, unit, icon: Icon, state, description }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="rounded-lg bg-blue-500/10 p-2">
          <Icon size={21} className="text-blue-400" />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-white">
        {value != null ? `${value} ${unit}` : "—"}
      </p>

      <p className={`mt-2 text-sm font-medium ${state.color}`}>
        {state.label}
      </p>

      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function ChartCard({ title, data, dataKey, color, unit, description }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
      <div className="mb-5">
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-slate-500">
          Немає даних для графіка
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />

            <XAxis
              dataKey="time"
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              minTickGap={25}
            />

            <YAxis
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              unit={unit}
              domain={["auto", "auto"]}
            />

            <Tooltip
              labelFormatter={(label) => `Час: ${label}`}
              formatter={(value) => [`${value}${unit}`, title]}
              contentStyle={{
                backgroundColor: "#020617",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#fff",
              }}
            />

            <Line
              type="monotone"
              dataKey={dataKey}
              name={title}
              stroke={color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function Monitoring() {
  const [telemetry, setTelemetry] = useState([]);
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [telemetryData, unitsData] = await Promise.all([
        api.getTelemetry(),
        api.getUnits(),
      ]);

      setTelemetry(toArray(telemetryData));
      setUnits(toArray(unitsData));
    } catch (err) {
      setError(err.message || "Не вдалося завантажити телеметрію");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const unitTelemetry = useMemo(() => {
    const filtered =
      selectedUnit === "ALL"
        ? telemetry
        : telemetry.filter(
            (item) => String(item.unitId) === selectedUnit
          );

    return [...filtered].sort(
      (a, b) => new Date(a.recordedAt) - new Date(b.recordedAt)
    );
  }, [telemetry, selectedUnit]);

  const latestTelemetry = unitTelemetry.length
    ? unitTelemetry[unitTelemetry.length - 1]
    : null;

  const chartData = useMemo(
    () =>
      unitTelemetry.map((item) => ({
        ...item,
        time: formatTime(item.recordedAt),
      })),
    [unitTelemetry]
  );

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...unitTelemetry]
      .reverse()
      .filter((item) => {
        const inventoryCode = item.unit?.inventoryCode || "";
        const date = formatDate(item.recordedAt);

        return (
          !query ||
          inventoryCode.toLowerCase().includes(query) ||
          date.toLowerCase().includes(query)
        );
      });
  }, [unitTelemetry, search]);

  const temperatureState = getTemperatureState(
    latestTelemetry?.temperatureC
  );

  const voltageState = getVoltageState(latestTelemetry?.voltageV);

  const hasCritical =
    temperatureState.label === "Критична" ||
    voltageState.label === "Критична";

  const hasWarning =
    temperatureState.label === "Попередження" ||
    voltageState.label === "Попередження";

  const equipmentState = !latestTelemetry
    ? { label: "Немає даних", color: "text-gray-400" }
    : hasCritical
      ? { label: "Критичний стан", color: "text-red-400" }
      : hasWarning
        ? { label: "Потребує уваги", color: "text-amber-400" }
        : { label: "Нормальний стан", color: "text-emerald-400" };

  const selectedUnitName =
    selectedUnit === "ALL"
      ? "Усі накопичувачі"
      : units.find((unit) => String(unit.id) === selectedUnit)
          ?.inventoryCode || "Накопичувач";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Моніторинг обладнання
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Контроль температури, напруги та історії IoT-вимірювань
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Оновити дані
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} />
            Помилка завантаження: {error}
          </div>
          <p className="mt-1 text-xs text-red-300/70">
            Перевір підключення до Backend та доступність Render.
          </p>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-400">Вибране обладнання</p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              {selectedUnitName}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Battery size={19} className="text-blue-400" />

            <select
              value={selectedUnit}
              onChange={(event) => setSelectedUnit(event.target.value)}
              className="w-full min-w-56 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="ALL">Усі накопичувачі</option>

              {units.map((unit) => (
                <option key={unit.id} value={String(unit.id)}>
                  {unit.inventoryCode} — {unit.model}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center gap-3 text-slate-400">
          <RefreshCw size={20} className="animate-spin" />
          Завантаження телеметрії...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              title="Температура"
              value={latestTelemetry?.temperatureC}
              unit="°C"
              icon={Thermometer}
              state={temperatureState}
              description="Останнє отримане вимірювання"
            />

            <MetricCard
              title="Напруга"
              value={latestTelemetry?.voltageV}
              unit="V"
              icon={Zap}
              state={voltageState}
              description="Останнє отримане вимірювання"
            />

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Стан обладнання</p>
                <Activity size={21} className="text-blue-400" />
              </div>

              <p className={`mt-4 text-2xl font-bold ${equipmentState.color}`}>
                {equipmentState.label}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Оцінка за останніми показниками телеметрії
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                {hasCritical || hasWarning ? (
                  <AlertTriangle size={15} className={equipmentState.color} />
                ) : (
                  <CheckCircle size={15} className={equipmentState.color} />
                )}
                {latestTelemetry
                  ? "Дані отримані"
                  : "Вимірювання відсутні"}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-white">
                  Історія телеметрії
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Час останнього вимірювання:{" "}
                  {formatDate(latestTelemetry?.recordedAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Clock size={16} />
                Записів: {unitTelemetry.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard
              title="Температура"
              data={chartData}
              dataKey="temperatureC"
              color="#f97316"
              unit=" °C"
              description="Зміна температури в часі"
            />

            <ChartCard
              title="Напруга"
              data={chartData}
              dataKey="voltageV"
              color="#3b82f6"
              unit=" V"
              description="Зміна напруги в часі"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
            <div className="border-b border-slate-800 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-white">
                    Журнал вимірювань
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Детальна історія отриманих IoT-показників
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Пошук за номером або датою..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/50 text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Час вимірювання</th>
                    <th className="px-5 py-4 font-medium">Накопичувач</th>
                    <th className="px-5 py-4 font-medium">Температура</th>
                    <th className="px-5 py-4 font-medium">Напруга</th>
                    <th className="px-5 py-4 font-medium">Стан</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHistory.map((item) => {
                    const tempState = getTemperatureState(item.temperatureC);
                    const voltState = getVoltageState(item.voltageV);

                    const critical =
                      tempState.label === "Критична" ||
                      voltState.label === "Критична";

                    const warning =
                      tempState.label === "Попередження" ||
                      voltState.label === "Попередження";

                    const state = critical
                      ? { label: "Критичний", color: "text-red-400" }
                      : warning
                        ? { label: "Попередження", color: "text-amber-400" }
                        : { label: "Норма", color: "text-emerald-400" };

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-slate-800/70 text-slate-300 transition hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-4">
                          {formatDate(item.recordedAt)}
                        </td>

                        <td className="px-5 py-4">
                          {item.unit?.inventoryCode || `ID ${item.unitId}`}
                        </td>

                        <td className="px-5 py-4">
                          {item.temperatureC} °C
                        </td>

                        <td className="px-5 py-4">
                          {item.voltageV} V
                        </td>

                        <td className={`px-5 py-4 font-medium ${state.color}`}>
                          {state.label}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredHistory.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-5 py-10 text-center text-slate-500"
                      >
                        Вимірювання не знайдені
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
