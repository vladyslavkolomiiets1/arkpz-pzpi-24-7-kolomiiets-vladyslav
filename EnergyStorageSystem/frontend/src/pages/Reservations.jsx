import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  CalendarDays,
} from "lucide-react";
import api from "../services/api";

const STATUSES = {
  PENDING: "Очікує підтвердження",
  APPROVED: "Затверджено",
  REJECTED: "Відхилено",
  CANCELLED: "Скасовано",
  COMPLETED: "Завершено",
};

const STATUS_STYLES = {
  PENDING: "bg-amber-500/10 text-amber-400",
  APPROVED: "bg-emerald-500/10 text-emerald-400",
  REJECTED: "bg-red-500/10 text-red-400",
  CANCELLED: "bg-slate-500/10 text-slate-400",
  COMPLETED: "bg-blue-500/10 text-blue-400",
};

const EMPTY_FORM = {
  userId: "",
  unitId: "",
  startAt: "",
  endAt: "",
};

const toLocalInput = (value) => {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [users, setUsers] = useState([]);
  const [units, setUnits] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [reservationData, userData, unitData] = await Promise.all([
        api.getReservations(),
        api.getUsers(),
        api.getUnits(),
      ]);

      setReservations(
        Array.isArray(reservationData)
          ? reservationData
          : reservationData
            ? [reservationData]
            : []
      );

      setUsers(
        Array.isArray(userData) ? userData : userData ? [userData] : []
      );

      setUnits(
        Array.isArray(unitData) ? unitData : unitData ? [unitData] : []
      );
    } catch (err) {
      setError(err.message || "Не вдалося завантажити дані");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredReservations = useMemo(() => {
    return reservations.filter((reservation) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        reservation.user?.fullName?.toLowerCase().includes(query) ||
        reservation.user?.email?.toLowerCase().includes(query) ||
        reservation.unit?.inventoryCode?.toLowerCase().includes(query) ||
        reservation.unit?.model?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || reservation.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [reservations, search, statusFilter]);

  const openCreateModal = () => {
    setEditingReservation(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (reservation) => {
    setEditingReservation(reservation);
    setForm({
      ...EMPTY_FORM,
      startAt: toLocalInput(reservation.startAt),
      endAt: toLocalInput(reservation.endAt),
    });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingReservation(null);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.startAt || !form.endAt) {
      setFormError("Вкажіть початок і завершення бронювання.");
      return;
    }

    const startAt = new Date(form.startAt);
    const endAt = new Date(form.endAt);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      setFormError("Некоректні дати бронювання.");
      return;
    }

    if (startAt >= endAt) {
      setFormError("Дата завершення має бути пізніше дати початку.");
      return;
    }

    try {
      setSaving(true);

      if (editingReservation) {
        await api.updateReservation(editingReservation.id, {
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
        });
      } else {
        if (!form.userId || !form.unitId) {
          setFormError("Оберіть користувача та накопичувач.");
          setSaving(false);
          return;
        }

        await api.createReservation({
          userId: Number(form.userId),
          unitId: Number(form.unitId),
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
        });
      }

      setModalOpen(false);
      setEditingReservation(null);
      setForm(EMPTY_FORM);
      await loadData();
    } catch (err) {
      setFormError(err.message || "Не вдалося зберегти бронювання");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (reservation, status) => {
    const actionLabels = {
      APPROVED: "затвердити",
      REJECTED: "відхилити",
      CANCELLED: "скасувати",
      COMPLETED: "завершити",
    };

    const confirmed = window.confirm(
      `Ви дійсно хочете ${actionLabels[status]} бронювання №${reservation.id}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.updateReservation(reservation.id, { status });
      await loadData();
    } catch (err) {
      setError(err.message || "Не вдалося змінити статус бронювання");
    }
  };

  const handleDelete = async (reservation) => {
    const confirmed = window.confirm(
      `Видалити бронювання №${reservation.id}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.deleteReservation(reservation.id);
      await loadData();
    } catch (err) {
      setError(err.message || "Не вдалося видалити бронювання");
    }
  };

  const getAvailableActions = (reservation) => {
    switch (reservation.status) {
      case "PENDING":
        return [
          { label: "Затвердити", status: "APPROVED", color: "text-emerald-400" },
          { label: "Відхилити", status: "REJECTED", color: "text-red-400" },
          { label: "Скасувати", status: "CANCELLED", color: "text-slate-400" },
        ];

      case "APPROVED":
        return [
          { label: "Завершити", status: "COMPLETED", color: "text-blue-400" },
          { label: "Скасувати", status: "CANCELLED", color: "text-slate-400" },
        ];

      default:
        return [];
    }
  };

  const statusCounts = Object.keys(STATUSES).reduce((result, status) => {
    result[status] = reservations.filter(
      (reservation) => reservation.status === status
    ).length;
    return result;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Бронювання</h2>
          <p className="mt-1 text-sm text-slate-400">
            Керування бронюваннями мобільних накопичувачів енергії
          </p>
        </div>

        <button
          onClick={openCreateModal}
          disabled={users.length === 0 || units.length === 0}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Створити бронювання
        </button>
      </div>

      {users.length === 0 && !loading && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-400">
          У системі немає користувачів. Створення бронювання недоступне.
        </div>
      )}

      {units.length === 0 && !loading && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-400">
          У системі немає накопичувачів для бронювання.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Object.entries(STATUSES).map(([status, label]) => (
          <div
            key={status}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-sm text-slate-400">{label}</p>
            <p className="mt-2 text-2xl font-bold text-white">
              {statusCounts[status] || 0}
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
              placeholder="Пошук за користувачем, кодом або моделлю..."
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
            onClick={loadData}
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
            Список бронювань ({filteredReservations.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Завантаження даних...
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <CalendarDays size={32} className="mx-auto mb-3 opacity-40" />
            Бронювань не знайдено
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">ID</th>
                  <th className="px-5 py-4">Користувач</th>
                  <th className="px-5 py-4">Накопичувач</th>
                  <th className="px-5 py-4">Початок</th>
                  <th className="px-5 py-4">Завершення</th>
                  <th className="px-5 py-4">Статус</th>
                  <th className="px-5 py-4 text-right">Дії</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredReservations.map((reservation) => {
                  const actions = getAvailableActions(reservation);
                  const canDelete = [
                    "PENDING",
                    "REJECTED",
                    "CANCELLED",
                  ].includes(reservation.status);

                  return (
                    <tr
                      key={reservation.id}
                      className="transition hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4 text-slate-400">
                        #{reservation.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {reservation.user?.fullName || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {reservation.user?.email || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {reservation.unit?.inventoryCode || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {reservation.unit?.model || ""}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                        {formatDate(reservation.startAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                        {formatDate(reservation.endAt)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                            STATUS_STYLES[reservation.status] ||
                            "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {STATUSES[reservation.status] || reservation.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-1">
                          {reservation.status === "PENDING" && (
                            <button
                              onClick={() => openEditModal(reservation)}
                              title="Змінити період"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-500/10 hover:text-blue-400"
                            >
                              <Pencil size={16} />
                            </button>
                          )}

                          {actions.map((action) => (
                            <button
                              key={action.status}
                              onClick={() =>
                                changeStatus(reservation, action.status)
                              }
                              title={action.label}
                              className={`rounded-lg px-2 py-1 text-xs transition hover:bg-slate-800 ${action.color}`}
                            >
                              {action.label}
                            </button>
                          ))}

                          {canDelete && (
                            <button
                              onClick={() => handleDelete(reservation)}
                              title="Видалити"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
                {editingReservation
                  ? `Редагування бронювання №${editingReservation.id}`
                  : "Нове бронювання"}
              </h3>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {!editingReservation && (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm text-slate-300">
                      Користувач
                    </label>
                    <select
                      name="userId"
                      value={form.userId}
                      onChange={handleChange}
                      required
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                    >
                      <option value="">Оберіть користувача</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.fullName} ({user.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm text-slate-300">
                      Накопичувач
                    </label>
                    <select
                      name="unitId"
                      value={form.unitId}
                      onChange={handleChange}
                      required
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                    >
                      <option value="">Оберіть накопичувач</option>
                      {units
                        .filter((unit) =>
                          ["AVAILABLE", "RESERVED"].includes(unit.status)
                        )
                        .map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {unit.inventoryCode} — {unit.model} (
                            {unit.status === "AVAILABLE"
                              ? "Доступний"
                              : "Зарезервований"}
                            )
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-sm text-slate-300">
                  Дата та час початку
                </label>
                <input
                  type="datetime-local"
                  name="startAt"
                  value={form.startAt}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-slate-300">
                  Дата та час завершення
                </label>
                <input
                  type="datetime-local"
                  name="endAt"
                  value={form.endAt}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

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

export default Reservations;
