import prisma from "../config/prisma.js";

const issueDetails = {
  id: true,
  reservationId: true,
  unitId: true,
  borrowerId: true,
  issuerId: true,
  issuedAt: true,
  dueAt: true,
  returnedAt: true,
  borrower: {
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
    },
  },
  issuer: {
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
      status: true,
    },
  },
};

const createServiceError = (message, status, code) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};

// Отримання всіх записів про видачу.
export const getAllIssues = async () => {
  return prisma.issueRecord.findMany({
    select: issueDetails,
    orderBy: { id: "asc" },
  });
};

// Отримання запису про видачу за ID.
export const getIssueById = async (id) => {
  return prisma.issueRecord.findUnique({
    where: { id },
    select: issueDetails,
  });
};

// Видача накопичувача за затвердженим бронюванням.
export const createIssue = async ({
  reservationId,
  issuerId,
  dueAt,
}) => {
  if (!(dueAt instanceof Date) || Number.isNaN(dueAt.getTime())) {
    throw createServiceError(
      "Invalid due date",
      400,
      "INVALID_DUE_DATE"
    );
  }

  if (dueAt <= new Date()) {
    throw createServiceError(
      "Due date must be in the future",
      400,
      "INVALID_DUE_DATE"
    );
  }

  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: {
        issueRecord: true,
        unit: true,
        user: true,
      },
    });

    if (!reservation) {
      throw createServiceError(
        "Reservation not found",
        404,
        "RESERVATION_NOT_FOUND"
      );
    }

    if (reservation.status !== "APPROVED") {
      throw createServiceError(
        "Only approved reservations can be issued",
        409,
        "RESERVATION_NOT_APPROVED"
      );
    }

    if (reservation.issueRecord) {
      throw createServiceError(
        "This reservation already has an issue record",
        409,
        "ISSUE_ALREADY_EXISTS"
      );
    }

    if (reservation.unit.status !== "AVAILABLE") {
      throw createServiceError(
        "Energy storage unit is not available for issue",
        409,
        "UNIT_NOT_AVAILABLE"
      );
    }

    const issuer = await tx.user.findUnique({
      where: { id: issuerId },
    });

    if (!issuer) {
      throw createServiceError(
        "Issuer not found",
        404,
        "ISSUER_NOT_FOUND"
      );
    }

    if (!["LAB_STAFF", "ADMIN"].includes(issuer.role)) {
      throw createServiceError(
        "Only laboratory staff or administrators can issue units",
        403,
        "ISSUER_FORBIDDEN"
      );
    }

    const issue = await tx.issueRecord.create({
      data: {
        reservationId,
        unitId: reservation.unitId,
        borrowerId: reservation.userId,
        issuerId,
        dueAt,
      },
      select: issueDetails,
    });

    await tx.energyStorageUnit.update({
        where: { id: reservation.unitId },
        data: { status: "ISSUED" },
    });

    const finalIssue = await tx.issueRecord.findUnique({
        where: { id: issue.id },
        select: issueDetails,
    });

    return finalIssue;
    });
};

// Повернення накопичувача.
export const returnIssue = async (id) => {
  return prisma.$transaction(async (tx) => {
    const issue = await tx.issueRecord.findUnique({
      where: { id },
    });

    if (!issue) {
      throw createServiceError(
        "Issue record not found",
        404,
        "ISSUE_NOT_FOUND"
      );
    }

    if (issue.returnedAt) {
      throw createServiceError(
        "This unit has already been returned",
        409,
        "UNIT_ALREADY_RETURNED"
      );
    }

    const updatedIssue = await tx.issueRecord.update({
      where: { id },
      data: { returnedAt: new Date() },
      select: issueDetails,
    });

    await tx.energyStorageUnit.update({
      where: { id: issue.unitId },
      data: { status: "AVAILABLE" },
    });

    if (issue.reservationId) {
      await tx.reservation.update({
        where: { id: issue.reservationId },
        data: { status: "COMPLETED" },
      });
    }

    const finalIssue = await tx.issueRecord.findUnique({
        where: { id },
        select: issueDetails,
    });

    return finalIssue;
  });
};
