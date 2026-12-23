import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  X,
  PackageCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import api from "../services/api";

const EMPTY_FORM = {
  reservationId: "",
  issuerId: "",
  dueAt: "",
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

const toArray = (data) => {
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
};

function Issues() {
  const [issues, setIssues] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [issueData, reservationData, userData] =
        await Promise.all([
          api.getIssues(),
          api.getReservations(),
          api.getUsers(),
        ]);

      setIssues(toArray(issueData));
      setReservations(toArray(reservationData));
      setUsers(toArray(userData));
    } catch (err) {
      setError(err.message || "Не вдалося завантажити дані");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const availableReservations = reservations.filter(
    (reservation) =>
      reservation.status === "APPROVED" &&
      !reservation.issueRecord
  );

  const eligibleIssuers = users.filter((user) =>
    ["LAB_STAFF", "ADMIN"].includes(user.role)
  );

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        String(issue.id).includes(query) ||
        issue.borrower?.fullName?.toLowerCase().includes(query) ||
        issue.borrower?.email?.toLowerCase().includes(query) ||
        issue.issuer?.fullName?.toLowerCase().includes(query) ||
        issue.unit?.inventoryCode?.toLowerCase().includes(query) ||
        issue.unit?.model?.toLowerCase().includes(query);

      const isReturned = Boolean(issue.returnedAt);
      const isOverdue =
        !isReturned && new Date(issue.dueAt) < new Date();

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ISSUED" && !isReturned && !isOverdue) ||
        (statusFilter === "RETURNED" && isReturned) ||
        (statusFilter === "OVERDUE" && isOverdue);

      return matchesSearch && matchesStatus;
    });
  }, [issues, search, statusFilter]);

  const activeCount = issues.filter(
    (issue) => !issue.returnedAt
  ).length;

  const returnedCount = issues.filter(
    (issue) => issue.returnedAt
  ).length;

  const overdueCount = issues.filter(
    (issue) =>
      !issue.returnedAt &&
      new Date(issue.dueAt) < new Date()
  ).length;

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setForm(EMPTY_FORM);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.reservationId || !form.issuerId || !form.dueAt) {
      setFormError("Заповніть усі поля.");
      return;
    }

    const dueAt = new Date(form.dueAt);

    if (Number.isNaN(dueAt.getTime()) || dueAt <= new Date()) {
      setFormError("Дата повернення повинна бути в майбутньому.");
      return;
    }

    try {
      setSaving(true);

      await api.createIssue({
        reservationId: Number(form.reservationId),
        issuerId: Number(form.issuerId),
        dueAt: dueAt.toISOString(),
      });

      setModalOpen(false);
      setForm(EMPTY_FORM);
      await loadData();
    } catch (err) {
      setFormError(err.message || "Не вдалося оформити видачу");
    } finally {
      setSaving(false);
    }
  };

  const handleReturn = async (issue) => {
    const confirmed = window.confirm(
      `Підтвердити повернення накопичувача ${issue.unit?.inventoryCode || ""}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.returnUnit(issue.id);
      await loadData();
    } catch (err) {
      setError(err.message || "Не вдалося оформити повернення");
    }
  };

  const getIssueStatus = (issue) => {
    if (issue.returnedAt) {
      return {
        label: "Повернуто",
        className: "bg-blue-500/10 text-blue-400",
      };
    }

    if (new Date(issue.dueAt) < new Date()) {
      return {
        label: "Прострочено",
        className: "bg-red-500/10 text-red-400",
      };
    }

    return {
      label: "Видано",
      className: "bg-amber-500/10 text-amber-400",
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Видача та повернення
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Облік видачі та повернення мобільних накопичувачів енергії
          </p>
        </div>

        <button
          onClick={openCreateModal}
          disabled={
            availableReservations.length === 0 ||
            eligibleIssuers.length === 0
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Оформити видачу
        </button>
      </div>

      {eligibleIssuers.length === 0 && !loading && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-400">
          У системі немає працівників лабораторії або адміністраторів.
          Оформлення видачі недоступне.
        </div>
      )}

      {availableReservations.length === 0 && !loading && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-400">
          Немає затверджених бронювань без запису про видачу.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Усього видач</p>
            <PackageCheck className="text-blue-400" size={20} />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {issues.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Зараз видано</p>
            <Clock className="text-amber-400" size={20} />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Повернуто</p>
            <CheckCircle2 className="text-emerald-400" size={20} />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {returnedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">Прострочено</p>
            <AlertTriangle className="text-red-400" size={20} />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {overdueCount}
          </p>
        </div>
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
              placeholder="Пошук за користувачем, накопичувачем або ID..."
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
            <option value="ALL">Усі записи</option>
            <option value="ISSUED">Видано</option>
            <option value="RETURNED">Повернуто</option>
            <option value="OVERDUE">Прострочено</option>
          </select>

          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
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
            Журнал видач ({filteredIssues.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Завантаження даних...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <PackageCheck
              size={32}
              className="mx-auto mb-3 opacity-40"
            />
            Записів про видачу не знайдено
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">ID</th>
                  <th className="px-5 py-4">Накопичувач</th>
                  <th className="px-5 py-4">Отримувач</th>
                  <th className="px-5 py-4">Видав</th>
                  <th className="px-5 py-4">Дата видачі</th>
                  <th className="px-5 py-4">Повернути до</th>
                  <th className="px-5 py-4">Повернено</th>
                  <th className="px-5 py-4">Статус</th>
                  <th className="px-5 py-4 text-right">Дії</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredIssues.map((issue) => {
                  const status = getIssueStatus(issue);

                  return (
                    <tr
                      key={issue.id}
                      className="transition hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4 text-slate-400">
                        #{issue.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {issue.unit?.inventoryCode || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {issue.unit?.model || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {issue.borrower?.fullName || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {issue.borrower?.email || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {issue.issuer?.fullName || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {issue.issuer?.role || ""}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                        {formatDate(issue.issuedAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                        {formatDate(issue.dueAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                        {formatDate(issue.returnedAt)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {!issue.returnedAt && (
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleReturn(issue)}
                              title="Оформити повернення"
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-emerald-400 transition hover:bg-emerald-500/10"
                            >
                              <RotateCcw size={15} />
                              Повернути
                            </button>
                          </div>
                        )}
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
                Оформлення видачі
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
                  Затверджене бронювання
                </label>

                <select
                  name="reservationId"
                  value={form.reservationId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Оберіть бронювання</option>

                  {availableReservations.map((reservation) => (
                    <option
                      key={reservation.id}
                      value={reservation.id}
                    >
                      №{reservation.id} —{" "}
                      {reservation.user?.fullName || "Користувач"} —{" "}
                      {reservation.unit?.inventoryCode || "Накопичувач"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-slate-300">
                  Працівник, який видає
                </label>

                <select
                  name="issuerId"
                  value={form.issuerId}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Оберіть працівника</option>

                  {eligibleIssuers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-slate-300">
                  Планова дата та час повернення
                </label>

                <input
                  type="datetime-local"
                  name="dueAt"
                  value={form.dueAt}
                  onChange={handleChange}
                  min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 16)}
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
                  {saving ? "Оформлення..." : "Підтвердити видачу"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Issues;
