import { useEffect, useMemo, useState } from "react";
import {
  Wrench,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Play,
  CheckCircle,
  XCircle,
  X,
  AlertCircle,
  Clock,
  Check,
  Filter,
} from "lucide-react";
import { api } from "../services/api";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const STATUSES = ["OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

const statusLabels = {
  OPEN: "Відкрито",
  IN_PROGRESS: "У процесі",
  COMPLETED: "Завершено",
  CANCELLED: "Скасовано",
};

const priorityLabels = {
  LOW: "Низький",
  MEDIUM: "Середній",
  HIGH: "Високий",
  CRITICAL: "Критичний",
};

const statusStyles = {
  OPEN: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  IN_PROGRESS: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  COMPLETED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  CANCELLED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

const priorityStyles = {
  LOW: "bg-gray-500/10 text-gray-400",
  MEDIUM: "bg-blue-500/10 text-blue-400",
  HIGH: "bg-orange-500/10 text-orange-400",
  CRITICAL: "bg-red-500/10 text-red-400",
};

const toArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  return data ? [data] : [];
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="rounded-xl border border-white/10 bg-[#171b27] p-5">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-400">{title}</p>
        <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      </div>
      <div className={`rounded-lg p-3 ${color}`}>
        <Icon size={22} />
      </div>
    </div>
  </div>
);

const Maintenance = () => {
  const [tasks, setTasks] = useState([]);
  const [units, setUnits] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    unitId: "",
    createdById: "",
    assignedToId: "",
    description: "",
    priority: "MEDIUM",
  });

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [tasksData, unitsData, usersData] = await Promise.all([
        api.getMaintenance(),
        api.getUnits(),
        api.getUsers(),
      ]);

      setTasks(toArray(tasksData));
      setUnits(toArray(unitsData));
      setUsers(toArray(usersData));
    } catch (err) {
      setError(err.message || "Не вдалося завантажити дані");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const eligibleUsers = useMemo(
    () =>
      users.filter((user) =>
        ["LAB_STAFF", "ADMIN"].includes(user.role)
      ),
    [users]
  );

  const availableUnits = useMemo(
    () => units.filter((unit) => unit.status !== "ISSUED"),
    [units]
  );

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.unit?.inventoryCode?.toLowerCase().includes(query) ||
        task.unit?.model?.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query) ||
        task.assignedTo?.fullName?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const stats = useMemo(
    () => ({
      total: tasks.length,
      open: tasks.filter((task) => task.status === "OPEN").length,
      inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
      completed: tasks.filter((task) => task.status === "COMPLETED").length,
    }),
    [tasks]
  );

  const openCreateModal = () => {
    setForm({
      unitId: "",
      createdById: eligibleUsers[0]?.id?.toString() || "",
      assignedToId: "",
      description: "",
      priority: "MEDIUM",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.unitId || !form.createdById || !form.description.trim()) {
      setFormError("Заповни всі обов'язкові поля.");
      return;
    }

    setActionLoading(true);

    try {
      await api.createMaintenance({
        unitId: Number(form.unitId),
        createdById: Number(form.createdById),
        assignedToId: form.assignedToId
          ? Number(form.assignedToId)
          : null,
        description: form.description.trim(),
        priority: form.priority,
      });

      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || "Не вдалося створити завдання");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = async (task, newStatus) => {
    const actionNames = {
      IN_PROGRESS: "розпочати виконання",
      COMPLETED: "завершити",
      CANCELLED: "скасувати",
    };

    if (
      !window.confirm(
        `Ти впевнений, що хочеш ${actionNames[newStatus]} це завдання?`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      await api.updateMaintenance(task.id, { status: newStatus });
      await loadData();
    } catch (err) {
      setError(err.message || "Не вдалося змінити статус завдання");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (task) => {
    if (
      !window.confirm(
        `Видалити завдання №${task.id}? Цю дію неможливо скасувати.`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      await api.deleteMaintenance(task.id);
      await loadData();
    } catch (err) {
      setError(err.message || "Не вдалося видалити завдання");
    } finally {
      setActionLoading(false);
    }
  };

  const renderActions = (task) => (
    <div className="flex items-center justify-end gap-2">
      {task.status === "OPEN" && (
        <button
          onClick={() => handleStatusChange(task, "IN_PROGRESS")}
          disabled={actionLoading}
          title="Розпочати виконання"
          className="rounded-lg p-2 text-amber-400 transition hover:bg-amber-500/10 disabled:opacity-40"
        >
          <Play size={17} />
        </button>
      )}

      {task.status === "IN_PROGRESS" && (
        <button
          onClick={() => handleStatusChange(task, "COMPLETED")}
          disabled={actionLoading}
          title="Завершити завдання"
          className="rounded-lg p-2 text-emerald-400 transition hover:bg-emerald-500/10 disabled:opacity-40"
        >
          <CheckCircle size={18} />
        </button>
      )}

      {["OPEN", "IN_PROGRESS"].includes(task.status) && (
        <button
          onClick={() => handleStatusChange(task, "CANCELLED")}
          disabled={actionLoading}
          title="Скасувати завдання"
          className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-500/10 disabled:opacity-40"
        >
          <XCircle size={18} />
        </button>
      )}

      {["OPEN", "CANCELLED"].includes(task.status) && (
        <button
          onClick={() => handleDelete(task)}
          disabled={actionLoading}
          title="Видалити завдання"
          className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
        >
          <Trash2 size={17} />
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Технічне обслуговування
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Керування завданнями з обслуговування обладнання
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadData}
            disabled={loading || actionLoading}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#171b27] px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Оновити
          </button>

          <button
            onClick={openCreateModal}
            disabled={eligibleUsers.length === 0 || availableUnits.length === 0}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={17} />
            Створити завдання
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Усього завдань"
          value={stats.total}
          icon={Wrench}
          color="bg-blue-500/10 text-blue-400"
        />
        <StatCard
          title="Відкриті"
          value={stats.open}
          icon={Clock}
          color="bg-sky-500/10 text-sky-400"
        />
        <StatCard
          title="У процесі"
          value={stats.inProgress}
          icon={RefreshCw}
          color="bg-amber-500/10 text-amber-400"
        />
        <StatCard
          title="Завершені"
          value={stats.completed}
          icon={Check}
          color="bg-emerald-500/10 text-emerald-400"
        />
      </div>

      {(eligibleUsers.length === 0 || availableUnits.length === 0) && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            {eligibleUsers.length === 0 ? (
              <>
                <p className="font-medium">
                  Немає доступних працівників
                </p>
                <p className="mt-1 text-amber-300/80">
                  Для створення завдання потрібен користувач із роллю
                  LAB_STAFF або ADMIN. Додамо його на сторінці Users.
                </p>
              </>
            ) : (
              <>
                <p className="font-medium">
                  Немає доступного обладнання для обслуговування
                </p>
                <p className="mt-1 text-amber-300/80">
                  Бекенд не дозволяє створювати завдання для обладнання,
                  яке зараз видано користувачу.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-[#171b27] p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Пошук за обладнанням, описом або працівником..."
              className="w-full rounded-lg border border-white/10 bg-[#10141f] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Filter
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full appearance-none rounded-lg border border-white/10 bg-[#10141f] py-2.5 pl-9 pr-8 text-sm text-gray-300 outline-none focus:border-blue-500 sm:w-44"
              >
                <option value="ALL">Усі статуси</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
              className="rounded-lg border border-white/10 bg-[#10141f] px-3 py-2.5 text-sm text-gray-300 outline-none focus:border-blue-500"
            >
              <option value="ALL">Усі пріоритети</option>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priorityLabels[priority]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#171b27]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-medium text-white">Список завдань</h2>
          <span className="text-sm text-gray-400">
            Знайдено: {filteredTasks.length}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-gray-400">
            <RefreshCw size={20} className="animate-spin" />
            Завантаження даних...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <Wrench size={36} className="mb-3 text-gray-600" />
            <p className="font-medium text-gray-300">
              Завдань не знайдено
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Спробуй змінити параметри пошуку або фільтри.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-[#10141f] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Обладнання</th>
                  <th className="px-5 py-4 font-medium">Опис завдання</th>
                  <th className="px-5 py-4 font-medium">Пріоритет</th>
                  <th className="px-5 py-4 font-medium">Статус</th>
                  <th className="px-5 py-4 font-medium">Відповідальний</th>
                  <th className="px-5 py-4 font-medium">Створено</th>
                  <th className="px-5 py-4 text-right font-medium">
                    Дії
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className="transition hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">
                        {task.unit?.inventoryCode || `Unit #${task.unitId}`}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {task.unit?.model || "—"}
                      </p>
                    </td>

                    <td className="max-w-xs px-5 py-4">
                      <p className="truncate text-gray-300" title={task.description}>
                        {task.description}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-md px-2.5 py-1 text-xs font-medium ${priorityStyles[task.priority] || priorityStyles.MEDIUM}`}
                      >
                        {priorityLabels[task.priority] || task.priority}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${statusStyles[task.status] || ""}`}
                      >
                        {statusLabels[task.status] || task.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-300">
                      {task.assignedTo?.fullName || "Не призначено"}
                    </td>

                    <td className="px-5 py-4 text-gray-400">
                      {formatDate(task.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      {renderActions(task)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsModalOpen(false);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-white/10 bg-[#171b27] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Нове завдання
                </h2>
                <p className="mt-1 text-sm text-gray-400">
                  Створення завдання технічного обслуговування
                </p>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5 p-6">
              {formError && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Обладнання <span className="text-red-400">*</span>
                </label>
                <select
                  required
                  value={form.unitId}
                  onChange={(event) =>
                    setForm({ ...form, unitId: event.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#10141f] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Обери обладнання</option>
                  {availableUnits.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.inventoryCode} — {unit.model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Створив завдання <span className="text-red-400">*</span>
                </label>
                <select
                  required
                  value={form.createdById}
                  onChange={(event) =>
                    setForm({ ...form, createdById: event.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#10141f] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Обери працівника</option>
                  {eligibleUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Відповідальний працівник
                </label>
                <select
                  value={form.assignedToId}
                  onChange={(event) =>
                    setForm({ ...form, assignedToId: event.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#10141f] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Не призначати</option>
                  {eligibleUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Опис завдання <span className="text-red-400">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Опиши проблему або необхідні роботи..."
                  className="w-full resize-y rounded-lg border border-white/10 bg-[#10141f] px-3 py-2.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Пріоритет
                </label>
                <select
                  value={form.priority}
                  onChange={(event) =>
                    setForm({ ...form, priority: event.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#10141f] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priorityLabels[priority]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/5"
                >
                  Скасувати
                </button>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-50"
                >
                  <Plus size={16} />
                  {actionLoading ? "Створення..." : "Створити завдання"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Maintenance;
