import prisma from "../config/prisma.js";

const reservationDetails = {
  id: true,
  startAt: true,
  endAt: true,
  status: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
    },
  },
  unit: {
    select: {
      id: true,
      inventoryCode: true,
      model: true,
      capacityWh: true,
      status: true,
    },
  },

  issueRecord: {
  select: {
    id: true,
    issuedAt: true,
    dueAt: true,
    returnedAt: true,
  },
},
};

// Статуси, які блокують інші бронювання.
const blockingStatuses = ["PENDING", "APPROVED"];

// Допустимі переходи між статусами.
const allowedStatusTransitions = {
  PENDING: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["CANCELLED", "COMPLETED"],
  REJECTED: [],
  CANCELLED: [],
  COMPLETED: [],
};

const createServiceError = (message, status, code) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};

const validatePeriod = (startAt, endAt) => {
  return (
    startAt instanceof Date &&
    endAt instanceof Date &&
    !Number.isNaN(startAt.getTime()) &&
    !Number.isNaN(endAt.getTime()) &&
    startAt < endAt
  );
};

// Перевірка, чи перетинаються два часові інтервали.
const hasTimeConflict = (startAt, endAt, existingStart, existingEnd) => {
  return startAt < existingEnd && endAt > existingStart;
};

export const getAllReservations = async () => {
  return prisma.reservation.findMany({
    select: reservationDetails,
    orderBy: { id: "asc" },
  });
};

export const getReservationById = async (id) => {
  return prisma.reservation.findUnique({
    where: { id },
    select: reservationDetails,
  });
};

export const createReservation = async (data) => {
  const { userId, unitId, startAt, endAt } = data;

  if (!validatePeriod(startAt, endAt)) {
    throw createServiceError(
      "End date must be later than start date",
      400,
      "INVALID_RESERVATION_PERIOD"
    );
  }

  return prisma.$transaction(async (tx) => {
    // Перевіряємо існування користувача.
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw createServiceError(
        "User not found",
        404,
        "USER_NOT_FOUND"
      );
    }

    // Перевіряємо існування накопичувача.
    const unit = await tx.energyStorageUnit.findUnique({
      where: { id: unitId },
      select: {
        id: true,
        status: true,
      },
    });

    if (!unit) {
      throw createServiceError(
        "Energy storage unit not found",
        404,
        "UNIT_NOT_FOUND"
      );
    }

    // Бронювати можна лише доступний або вже зарезервований накопичувач.
    // RESERVED дозволяє створювати бронювання на інші вільні часові інтервали.
    if (!["AVAILABLE", "RESERVED"].includes(unit.status)) {
      throw createServiceError(
        "Energy storage unit is not available for reservation",
        409,
        "UNIT_NOT_AVAILABLE"
      );
    }

    // Отримуємо активні бронювання цього накопичувача.
    const existingReservations = await tx.reservation.findMany({
      where: {
        unitId,
        status: {
          in: blockingStatuses,
        },
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
      },
    });

    // Перевіряємо перетин часових інтервалів.
    const conflict = existingReservations.some((reservation) =>
      hasTimeConflict(
        startAt,
        endAt,
        reservation.startAt,
        reservation.endAt
      )
    );

    if (conflict) {
      throw createServiceError(
        "Energy storage unit is already reserved for this period",
        409,
        "RESERVATION_TIME_CONFLICT"
      );
    }

    return tx.reservation.create({
      data: {
        userId,
        unitId,
        startAt,
        endAt,
      },
      select: reservationDetails,
    });
  });
};

export const updateReservation = async (id, data) => {
  return prisma.$transaction(async (tx) => {
    const current = await tx.reservation.findUnique({
      where: { id },
    });

    if (!current) {
      throw createServiceError(
        "Reservation not found",
        404,
        "RESERVATION_NOT_FOUND"
      );
    }

    // Перевіряємо можливість зміни дат.
    const finalStartAt = data.startAt ?? current.startAt;
    const finalEndAt = data.endAt ?? current.endAt;

    if (!validatePeriod(finalStartAt, finalEndAt)) {
      throw createServiceError(
        "End date must be later than start date",
        400,
        "INVALID_RESERVATION_PERIOD"
      );
    }

    const isChangingPeriod =
      data.startAt !== undefined || data.endAt !== undefined;

    if (isChangingPeriod && current.status !== "PENDING") {
      throw createServiceError(
        "Only pending reservations can have their dates changed",
        409,
        "RESERVATION_PERIOD_LOCKED"
      );
    }

    // Перевіряємо перетин з іншими активними бронюваннями.
    if (isChangingPeriod) {
      const existingReservations = await tx.reservation.findMany({
        where: {
          unitId: current.unitId,
          id: { not: id },
          status: {
            in: blockingStatuses,
          },
        },
        select: {
          startAt: true,
          endAt: true,
        },
      });

      const conflict = existingReservations.some((reservation) =>
        hasTimeConflict(
          finalStartAt,
          finalEndAt,
          reservation.startAt,
          reservation.endAt
        )
      );

      if (conflict) {
        throw createServiceError(
          "Energy storage unit is already reserved for this period",
          409,
          "RESERVATION_TIME_CONFLICT"
        );
      }
    }

    // Перевіряємо допустимість переходу статусу.
    if (data.status !== undefined && data.status !== current.status) {
      const allowedTransitions =
        allowedStatusTransitions[current.status] ?? [];

      if (!allowedTransitions.includes(data.status)) {
        throw createServiceError(
          `Cannot change reservation status from ${current.status} to ${data.status}`,
          409,
          "INVALID_STATUS_TRANSITION"
        );
      }
    }

    return tx.reservation.update({
      where: { id },
      data,
      select: reservationDetails,
    });
  });
};

export const deleteReservation = async (id) => {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
      },
    });

    if (!reservation) {
      throw createServiceError(
        "Reservation not found",
        404,
        "RESERVATION_NOT_FOUND"
      );
    }

    // Видаляти можна лише бронювання, які не були затверджені.
    if (!["PENDING", "REJECTED", "CANCELLED"].includes(reservation.status)) {
      throw createServiceError(
        "Cannot delete an approved or completed reservation",
        409,
        "RESERVATION_DELETE_FORBIDDEN"
      );
    }

    return tx.reservation.delete({
      where: { id },
    });
  });
};












