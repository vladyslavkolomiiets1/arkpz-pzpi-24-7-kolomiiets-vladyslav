import prisma from "../config/prisma.js";

const maintenanceDetails = {
  id: true,
  unitId: true,
  createdById: true,
  assignedToId: true,
  description: true,
  status: true,
  priority: true,
  createdAt: true,
  completedAt: true,
  unit: {
    select: {
      id: true,
      inventoryCode: true,
      model: true,
      status: true,
    },
  },
  createdBy: {
    select: {
      id: true,
      fullName: true,
      role: true,
    },
  },
  assignedTo: {
    select: {
      id: true,
      fullName: true,
      role: true,
    },
  },
};

const createServiceError = (message, status, code) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};

const allowedRoles = ["LAB_STAFF", "ADMIN"];

export const getAllMaintenanceTasks = async () =>
  prisma.maintenanceTask.findMany({
    select: maintenanceDetails,
    orderBy: { createdAt: "desc" },
  });

export const getMaintenanceTaskById = async (id) =>
  prisma.maintenanceTask.findUnique({
    where: { id },
    select: maintenanceDetails,
  });

export const createMaintenanceTask = async (data) =>
  prisma.$transaction(async (tx) => {
    const unit = await tx.energyStorageUnit.findUnique({
      where: { id: data.unitId },
    });

    if (!unit) {
      throw createServiceError(
        "Energy storage unit not found",
        404,
        "UNIT_NOT_FOUND"
      );
    }

    if (unit.status === "ISSUED") {
      throw createServiceError(
        "Cannot create maintenance task for an issued unit",
        409,
        "UNIT_CURRENTLY_ISSUED"
      );
    }

    const creator = await tx.user.findUnique({
      where: { id: data.createdById },
    });

    if (!creator) {
      throw createServiceError(
        "Creator not found",
        404,
        "CREATOR_NOT_FOUND"
      );
    }

    if (!allowedRoles.includes(creator.role)) {
      throw createServiceError(
        "Only laboratory staff or administrators can create maintenance tasks",
        403,
        "CREATOR_FORBIDDEN"
      );
    }

    if (data.assignedToId) {
      const assignee = await tx.user.findUnique({
        where: { id: data.assignedToId },
      });

      if (!assignee) {
        throw createServiceError(
          "Assigned employee not found",
          404,
          "ASSIGNEE_NOT_FOUND"
        );
      }

      if (!allowedRoles.includes(assignee.role)) {
        throw createServiceError(
          "Assigned user must be laboratory staff or administrator",
          403,
          "ASSIGNEE_FORBIDDEN"
        );
      }
    }

    const task = await tx.maintenanceTask.create({
      data: {
        unitId: data.unitId,
        createdById: data.createdById,
        assignedToId: data.assignedToId || null,
        description: data.description,
        priority: data.priority || "MEDIUM",
      },
      select: maintenanceDetails,
    });

    await tx.energyStorageUnit.update({
      where: { id: data.unitId },
      data: { status: "MAINTENANCE" },
    });

    return tx.maintenanceTask.findUnique({
      where: { id: task.id },
      select: maintenanceDetails,
    });
  });

export const updateMaintenanceTask = async (id, data) =>
  prisma.$transaction(async (tx) => {
    const task = await tx.maintenanceTask.findUnique({
      where: { id },
    });

    if (!task) {
      throw createServiceError(
        "Maintenance task not found",
        404,
        "MAINTENANCE_TASK_NOT_FOUND"
      );
    }

    if (data.status === "IN_PROGRESS" && task.status !== "OPEN") {
      throw createServiceError(
        "Only open tasks can be started",
        409,
        "INVALID_MAINTENANCE_TRANSITION"
      );
    }

    if (data.status === "COMPLETED" && task.status !== "IN_PROGRESS") {
      throw createServiceError(
        "Only in-progress tasks can be completed",
        409,
        "INVALID_MAINTENANCE_TRANSITION"
      );
    }

    if (
      data.status === "CANCELLED" &&
      !["OPEN", "IN_PROGRESS"].includes(task.status)
    ) {
      throw createServiceError(
        "This maintenance task cannot be cancelled",
        409,
        "INVALID_MAINTENANCE_TRANSITION"
      );
    }

    if (data.status === "IN_PROGRESS") {
      await tx.energyStorageUnit.update({
        where: { id: task.unitId },
        data: { status: "MAINTENANCE" },
      });
    }

    if (data.status === "COMPLETED" || data.status === "CANCELLED") {
      const otherActiveTasks = await tx.maintenanceTask.count({
        where: {
          unitId: task.unitId,
          id: { not: id },
          status: { in: ["OPEN", "IN_PROGRESS"] },
        },
      });

      if (otherActiveTasks === 0) {
        await tx.energyStorageUnit.update({
          where: { id: task.unitId },
          data: { status: "AVAILABLE" },
        });
      }
    }

    return tx.maintenanceTask.update({
      where: { id },
      data: {
        ...data,
        ...(data.status === "COMPLETED"
          ? { completedAt: new Date() }
          : {}),
      },
      select: maintenanceDetails,
    });
  });

export const deleteMaintenanceTask = async (id) =>
  prisma.$transaction(async (tx) => {
    const task = await tx.maintenanceTask.findUnique({
      where: { id },
    });

    if (!task) {
      throw createServiceError(
        "Maintenance task not found",
        404,
        "MAINTENANCE_TASK_NOT_FOUND"
      );
    }

    if (["IN_PROGRESS", "COMPLETED"].includes(task.status)) {
      throw createServiceError(
        "Cannot delete an in-progress or completed maintenance task",
        409,
        "MAINTENANCE_DELETE_FORBIDDEN"
      );
    }

    if (task.status === "OPEN") {
      const otherActiveTasks = await tx.maintenanceTask.count({
        where: {
          unitId: task.unitId,
          id: { not: id },
          status: { in: ["OPEN", "IN_PROGRESS"] },
        },
      });

      if (otherActiveTasks === 0) {
        await tx.energyStorageUnit.update({
          where: { id: task.unitId },
          data: { status: "AVAILABLE" },
        });
      }
    }

    return tx.maintenanceTask.delete({
      where: { id },
      select: maintenanceDetails,
    });
  });
