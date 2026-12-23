import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Battery,
  RefreshCw,
  X,
} from "lucide-react";
import api from "../services/api";

const STATUSES = {
  AVAILABLE: "Доступний",
  RESERVED: "Зарезервований",
  ISSUED: "Виданий",
  MAINTENANCE: "На обслуговуванні",
};

const STATUS_STYLES = {
  AVAILABLE: "bg-emerald-500/10 text-emerald-400",
  RESERVED: "bg-amber-500/10 text-amber-400",
  ISSUED: "bg-blue-500/10 text-blue-400",
  MAINTENANCE: "bg-red-500/10 text-red-400",
};

const EMPTY_FORM = {
  inventoryCode: "",
  model: "",
  capacityWh: "",
  voltageV: "",
  status: "AVAILABLE",
};

function Units() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadUnits = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await api.getUnits();
      setUnits(Array.isArray(data) ? data : data ? [data] : []);
    } catch (err) {
      setError(err.message || "Не вдалося завантажити накопичувачі");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUnits();
  }, []);

  const filteredUnits = useMemo(() => {
    return units.filter((unit) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        unit.inventoryCode?.toLowerCase().includes(query) ||
        unit.model?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || unit.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [units, search, statusFilter]);

  const openCreateModal = () => {
    setEditingUnit(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (unit) => {
    setEditingUnit(unit);
    setForm({
      inventoryCode: unit.inventoryCode,
      model: unit.model,
      capacityWh: String(unit.capacityWh),
      voltageV: String(unit.voltageV),
      status: unit.status,
    });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingUnit(null);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const capacityWh = Number(form.capacityWh);
    const voltageV = Number(form.voltageV);

    if (
      !form.inventoryCode.trim() ||
      !form.model.trim() ||
      !Number.isFinite(capacityWh) ||
      capacityWh <= 0 ||
      !Number.isFinite(voltageV) ||
      voltageV <= 0
    ) {
      setFormError("Заповніть усі поля коректними значеннями.");
      return;
    }

    const payload = {
      inventoryCode: form.inventoryCode.trim(),
      model: form.model.trim(),
      capacityWh,
      voltageV,
    };

    if (editingUnit) {
      payload.status = form.status;
    }

    try {
      setSaving(true);

      if (editingUnit) {
        await api.updateUnit(editingUnit.id, payload);
      } else {
        await api.createUnit(payload);
      }

      setModalOpen(false);
      setEditingUnit(null);
      setForm(EMPTY_FORM);
      await loadUnits();
    } catch (err) {
      setFormError(err.message || "Не вдалося зберегти накопичувач");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (unit) => {
    const confirmed = window.confirm(
      `Ви дійсно хочете видалити накопичувач ${unit.inventoryCode}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.deleteUnit(unit.id);
      await loadUnits();
    } catch (err) {
      setError(err.message || "Не вдалося видалити накопичувач");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Накопичувачі енергії
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Керування мобільними накопичувачами енергії
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          <Plus size={18} />
          Додати накопичувач
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(STATUSES).map(([status, label]) => (
          <div
            key={status}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-sm text-slate-400">{label}</p>
            <p className="mt-2 text-2xl font-bold text-white">
              {units.filter((unit) => unit.status === status).length}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              placeholder="Пошук за кодом або моделлю..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="ALL">Усі статуси</option>
            {Object.entries(STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <button
            onClick={loadUnits}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Оновити
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="border-b border-slate-800 px-5 py-4">
          <h3 className="font-semibold text-white">
            Список накопичувачів ({filteredUnits.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Завантаження даних...
          </div>
        ) : filteredUnits.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <Battery size={32} className="mx-auto mb-3 opacity-40" />
            Накопичувачів не знайдено
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">ID</th>
                  <th className="px-5 py-4">Інвентарний код</th>
                  <th className="px-5 py-4">Модель</th>
                  <th className="px-5 py-4">Ємність</th>
                  <th className="px-5 py-4">Напруга</th>
                  <th className="px-5 py-4">Статус</th>
                  <th className="px-5 py-4 text-right">Дії</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredUnits.map((unit) => (
                  <tr
                    key={unit.id}
                    className="transition hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-4 text-slate-400">
                      #{unit.id}
                    </td>
                    <td className="px-5 py-4 font-medium text-white">
                      {unit.inventoryCode}
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      {unit.model}
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      {Number(unit.capacityWh).toLocaleString("uk-UA")} Wh
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      {unit.voltageV} V
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          STATUS_STYLES[unit.status] ||
                          "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {STATUSES[unit.status] || unit.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(unit)}
                          title="Редагувати"
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-500/10 hover:text-blue-400"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(unit)}
                          title="Видалити"
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <h3 className="text-lg font-semibold text-white">
                {editingUnit ? "Редагування накопичувача" : "Новий накопичувач"}
              </h3>
              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm text-slate-300">
                  Інвентарний код
                </label>
                <input
                  name="inventoryCode"
                  value={form.inventoryCode}
                  onChange={handleChange}
                  required
                  placeholder="ESS-001"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-slate-300">
                  Модель
                </label>
                <input
                  name="model"
                  value={form.model}
                  onChange={handleChange}
                  required
                  placeholder="PowerBank 20000"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm text-slate-300">
                    Ємність (Wh)
                  </label>
                  <input
                    type="number"
                    name="capacityWh"
                    value={form.capacityWh}
                    onChange={handleChange}
                    min="1"
                    step="any"
                    required
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm text-slate-300">
                    Напруга (V)
                  </label>
                  <input
                    type="number"
                    name="voltageV"
                    value={form.voltageV}
                    onChange={handleChange}
                    min="0.01"
                    step="any"
                    required
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {editingUnit && (
                <div>
                  <label className="mb-1.5 block text-sm text-slate-300">
                    Статус
                  </label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  >
                    {Object.entries(STATUSES).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formError && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {saving ? "Збереження..." : "Зберегти"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Units;
