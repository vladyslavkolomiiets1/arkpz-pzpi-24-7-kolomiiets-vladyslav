const API_BASE_URL = import.meta.env.VITE_API_URL;

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Сервер повернув некоректну JSON-відповідь");
    }
  }

  if (!response.ok) {
    throw new Error(
      data?.error || data?.message || `Помилка API: ${response.status}`
    );
  }

  return data;
}

export const api = {
  getUnits: () => request("/units"),
  getUnit: (id) => request(`/units/${id}`),
  createUnit: (data) =>
    request("/units", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateUnit: (id, data) =>
    request(`/units/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteUnit: (id) =>
    request(`/units/${id}`, {
      method: "DELETE",
    }),

  getUsers: () => request("/users"),

  createUser: (data) =>
    request("/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateUser: (id, data) =>
    request(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteUser: (id) =>
    request(`/users/${id}`, {
      method: "DELETE",
    }),
    
  getReservations: () => request("/reservations"),

  createReservation: (data) =>
  request("/reservations", {
    method: "POST",
    body: JSON.stringify(data),
  }),

updateReservation: (id, data) =>
  request(`/reservations/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }),

deleteReservation: (id) =>
  request(`/reservations/${id}`, {
    method: "DELETE",
  }),

  getIssues: () => request("/issues"),
  createIssue: (data) =>
    request("/issues", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  returnUnit: (id) =>
    request(`/issues/${id}/return`, {
      method: "POST",
    }),

getMaintenance: () => request("/maintenance"),

  createMaintenance: (data) =>
    request("/maintenance", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateMaintenance: (id, data) =>
    request(`/maintenance/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteMaintenance: (id) =>
    request(`/maintenance/${id}`, {
      method: "DELETE",
    }),
  getTelemetry: () => request("/telemetry"),
};

export default api;

