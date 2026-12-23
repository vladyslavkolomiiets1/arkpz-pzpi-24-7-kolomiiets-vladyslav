import { useEffect, useMemo, useState } from "react";
import {
  Users as UsersIcon,
  UserPlus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Shield,
  GraduationCap,
  Wrench,
  BookOpen,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import api from "../services/api";

const ROLES = [
  { value: "STUDENT", label: "Студент", icon: GraduationCap },
  { value: "LECTURER", label: "Викладач", icon: BookOpen },
  { value: "LAB_STAFF", label: "Працівник лабораторії", icon: Wrench },
  { value: "ADMIN", label: "Адміністратор", icon: Shield },
];

const emptyForm = {
  fullName: "",
  email: "",
  password: "",
  role: "STUDENT",
};

const getRoleLabel = (role) =>
  ROLES.find((item) => item.value === role)?.label || role;

const getRoleStyle = (role) => {
  const styles = {
    STUDENT: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    LECTURER: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    LAB_STAFF: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    ADMIN: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  };

  return styles[role] || "bg-gray-500/10 text-gray-400 border-gray-500/20";
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#151b2b] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <div className={`rounded-lg p-2 ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <p className="mt-4 text-3xl font-semibold text-white">{value}</p>
    </div>
  );
}

function UserModal({ user, onClose, onSave, saving }) {
  const [form, setForm] = useState(() =>
    user
      ? {
          fullName: user.fullName || "",
          email: user.email || "",
          password: "",
          role: user.role || "STUDENT",
        }
      : emptyForm
  );

  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.fullName.trim()) {
      setError("Введіть ім'я користувача.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Введіть коректну email-адресу.");
      return;
    }

    if (!user && form.password.length < 8) {
      setError("Пароль повинен містити щонайменше 8 символів.");
      return;
    }

    if (user && form.password && form.password.length < 8) {
      setError("Новий пароль повинен містити щонайменше 8 символів.");
      return;
    }

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
    };

    if (form.password) {
      payload.password = form.password;
    }

    try {
      await onSave(payload);
    } catch (err) {
      setError(err.message || "Не вдалося зберегти користувача.");
    }
  };

  const inputClass =
    "mt-2 w-full rounded-lg border border-white/10 bg-[#0d1321] px-3 py-2.5 text-sm text-white outline-none transition focus:border-blue-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151b2b] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {user ? "Редагування користувача" : "Новий користувач"}
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Заповніть інформацію про користувача
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="text-sm text-gray-300">Повне ім'я *</label>
            <input
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Іван Петренко"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="text-sm text-gray-300">Email *</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="user@example.com"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="text-sm text-gray-300">
              {user ? "Новий пароль" : "Пароль *"}
            </label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder={
                user ? "Залиште порожнім, щоб не змінювати" : "Мінімум 8 символів"
              }
              className={inputClass}
              autoComplete="new-password"
            />
            {user && (
              <p className="mt-1 text-xs text-gray-500">
                Якщо пароль не потрібно змінювати, залиште поле порожнім.
              </p>
            )}
          </div>

          <div>
            <label className="text-sm text-gray-300">Роль *</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className={inputClass}
            >
              {ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Збереження..." : user ? "Зберегти" : "Створити"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [modalUser, setModalUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadUsers = async () => {
    try {
      setError("");
      const data = await api.getUsers();
      setUsers(Array.isArray(data) ? data : data ? [data] : []);
    } catch (err) {
      setError(err.message || "Не вдалося завантажити користувачів.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !normalizedSearch ||
        user.fullName?.toLowerCase().includes(normalizedSearch) ||
        user.email?.toLowerCase().includes(normalizedSearch);

      const matchesRole =
        roleFilter === "ALL" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const roleCounts = useMemo(
    () =>
      Object.fromEntries(
        ROLES.map((role) => [
          role.value,
          users.filter((user) => user.role === role.value).length,
        ])
      ),
    [users]
  );

  const showSuccess = (message) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const openCreateModal = () => {
    setModalUser(null);
    setModalOpen(true);
  };

  const openEditModal = (user) => {
    setModalUser(user);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setModalUser(null);
  };

  const saveUser = async (payload) => {
    setSaving(true);

    try {
      if (modalUser) {
        await api.updateUser(modalUser.id, payload);
        showSuccess("Дані користувача успішно оновлено.");
      } else {
        await api.createUser(payload);
        showSuccess("Користувача успішно створено.");
      }

      setModalOpen(false);
      setModalUser(null);
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (user) => {
    const confirmed = window.confirm(
      `Видалити користувача "${user.fullName}"?\n\nЯкщо користувач має пов'язані записи, сервер не дозволить його видалити.`
    );

    if (!confirmed) return;

    setDeletingId(user.id);
    setError("");
    setSuccess("");

    try {
      await api.deleteUser(user.id);
      showSuccess("Користувача успішно видалено.");
      await loadUsers();
    } catch (err) {
      setError(err.message || "Не вдалося видалити користувача.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Користувачі</h1>
          <p className="mt-1 text-sm text-gray-400">
            Керування обліковими записами та ролями системи
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadUsers}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Оновити
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
          >
            <UserPlus size={17} />
            Додати користувача
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Усього користувачів"
          value={users.length}
          icon={UsersIcon}
          color="bg-blue-500/10 text-blue-400"
        />
        <StatCard
          title="Студенти"
          value={roleCounts.STUDENT || 0}
          icon={GraduationCap}
          color="bg-blue-500/10 text-blue-400"
        />
        <StatCard
          title="Викладачі"
          value={roleCounts.LECTURER || 0}
          icon={BookOpen}
          color="bg-purple-500/10 text-purple-400"
        />
        <StatCard
          title="Персонал та адміністратори"
          value={(roleCounts.LAB_STAFF || 0) + (roleCounts.ADMIN || 0)}
          icon={Shield}
          color="bg-emerald-500/10 text-emerald-400"
        />
      </div>

      <div className="rounded-xl border border-white/10 bg-[#151b2b] p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Пошук за ім'ям або email..."
              className="w-full rounded-lg border border-white/10 bg-[#0d1321] py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="rounded-lg border border-white/10 bg-[#0d1321] px-4 py-2.5 text-sm text-gray-300 outline-none focus:border-blue-500"
          >
            <option value="ALL">Усі ролі</option>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#151b2b]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">Список користувачів</h2>
            <p className="mt-1 text-xs text-gray-500">
              Знайдено: {filteredUsers.length} із {users.length}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-gray-400">
            <RefreshCw size={20} className="animate-spin" />
            Завантаження користувачів...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <UsersIcon size={36} className="mb-3 text-gray-600" />
            <p className="font-medium text-gray-300">
              {users.length === 0
                ? "Користувачів поки немає"
                : "Користувачів не знайдено"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {users.length === 0
                ? "Додайте першого користувача системи."
                : "Змініть параметри пошуку або фільтрації."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">ID</th>
                  <th className="px-5 py-4 font-medium">Користувач</th>
                  <th className="px-5 py-4 font-medium">Роль</th>
                  <th className="px-5 py-4 font-medium">Дата створення</th>
                  <th className="px-5 py-4 text-right font-medium">
                    Дії
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4 text-gray-500">#{user.id}</td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">
                        {user.fullName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {user.email}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getRoleStyle(user.role)}`}
                      >
                        {getRoleLabel(user.role)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-400">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(user)}
                          title="Редагувати"
                          className="rounded-lg border border-white/10 p-2 text-gray-400 hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-400"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => deleteUser(user)}
                          disabled={deletingId === user.id}
                          title="Видалити"
                          className="rounded-lg border border-white/10 p-2 text-gray-400 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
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
        <UserModal
          user={modalUser}
          onClose={closeModal}
          onSave={saveUser}
          saving={saving}
        />
      )}
    </div>
  );
}
