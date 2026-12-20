
import {
  getAllMaintenanceTasks,
  getMaintenanceTaskById,
  createMaintenanceTask,
  updateMaintenanceTask,
  deleteMaintenanceTask,
} from "../services/maintenanceService.js";

const validStatuses = [
  "OPEN",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const validPriorities = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
];

const isValidId = (id) =>
  Number.isInteger(Number(id)) && Number(id) > 0;

const handleError = (res, error, defaultMessage) => {
  console.error(error);

  if (error.status) {
    return res.status(error.status).json({
      error: error.message,
      code: error.code,
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      error: "Maintenance task not found",
    });
  }

  return res.status(500).json({
    error: defaultMessage,
  });
};

// GET /api/maintenance
export const getMaintenanceTasks = async (req, res) => {
  try {
    const tasks = await getAllMaintenanceTasks();
    res.json(tasks);
  } catch (error) {
    handleError(res, error, "Failed to retrieve maintenance tasks");
  }
};

// GET /api/maintenance/:id
export const getMaintenanceTask = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid task ID",
      });
    }

    const task = await getMaintenanceTaskById(Number(req.params.id));

    if (!task) {
      return res.status(404).json({
        error: "Maintenance task not found",
      });
    }

    res.json(task);
  } catch (error) {
    handleError(res, error, "Failed to retrieve maintenance task");
  }
};

// POST /api/maintenance
export const createMaintenanceTaskHandler = async (req, res) => {
  try {
    const {
      unitId,
      createdById,
      assignedToId,
      description,
      priority,
    } = req.body;

    if (
      !Number.isInteger(unitId) ||
      unitId <= 0 ||
      !Number.isInteger(createdById) ||
      createdById <= 0
    ) {
      return res.status(400).json({
        error: "Valid unitId and createdById are required",
      });
    }

    if (
      typeof description !== "string" ||
      description.trim().length === 0
    ) {
      return res.status(400).json({
        error: "Description is required",
      });
    }

    if (
      assignedToId !== undefined &&
      assignedToId !== null &&
      (!Number.isInteger(assignedToId) || assignedToId <= 0)
    ) {
      return res.status(400).json({
        error: "Invalid assignedToId",
      });
    }

    if (priority !== undefined && !validPriorities.includes(priority)) {
      return res.status(400).json({
        error: "Invalid priority",
      });
    }

    const task = await createMaintenanceTask({
      unitId,
      createdById,
      assignedToId,
      description: description.trim(),
      priority,
    });

    res.status(201).json(task);
  } catch (error) {
    handleError(res, error, "Failed to create maintenance task");
  }
};

// PUT /api/maintenance/:id
export const updateMaintenanceTaskHandler = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid task ID",
      });
    }

    const id = Number(req.params.id);
    const { description, status, priority, assignedToId } = req.body;

    const updateData = {};

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        !description.trim()
      ) {
        return res.status(400).json({
          error: "Invalid description",
        });
      }

      updateData.description = description.trim();
    }

    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          error: "Invalid status",
        });
      }

      updateData.status = status;
    }

    if (priority !== undefined) {
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({
          error: "Invalid priority",
        });
      }

      updateData.priority = priority;
    }

    if (assignedToId !== undefined) {
      if (
        assignedToId !== null &&
        (!Number.isInteger(assignedToId) || assignedToId <= 0)
      ) {
        return res.status(400).json({
          error: "Invalid assignedToId",
        });
      }

      updateData.assignedToId = assignedToId;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        error: "No valid fields to update",
      });
    }

    const task = await updateMaintenanceTask(id, updateData);

    res.json(task);
  } catch (error) {
    handleError(res, error, "Failed to update maintenance task");
  }
};

// DELETE /api/maintenance/:id
export const deleteMaintenanceTaskHandler = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid task ID",
      });
    }

    const task = await deleteMaintenanceTask(Number(req.params.id));

    res.json(task);
  } catch (error) {
    handleError(res, error, "Failed to delete maintenance task");
  }
};
