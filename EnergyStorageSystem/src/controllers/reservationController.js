import * as reservationService from "../services/reservationService.js";

const validStatuses = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
];

const isValidId = (id) => {
  return Number.isInteger(id) && id > 0;
};

const isValidDate = (value) => {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    !Number.isNaN(Date.parse(value))
  );
};

const validatePeriod = (startAt, endAt) => {
  return new Date(startAt) < new Date(endAt);
};

// Єдиний обробник помилок бізнес-логіки.
const handleError = (res, error, defaultMessage) => {
  console.error(error);

  if (error.status) {
    return res.status(error.status).json({
      error: error.message,
      code: error.code,
    });
  }

  if (error.code === "P2003") {
    return res.status(409).json({
      error: "Related records prevent this operation",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      error: "Reservation not found",
    });
  }

  return res.status(500).json({
    error: defaultMessage,
  });
};

export const getReservations = async (req, res) => {
  try {
    const reservations =
      await reservationService.getAllReservations();

    return res.json(reservations);
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to get reservations"
    );
  }
};

export const getReservation = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "Invalid reservation ID",
      });
    }

    const reservation =
      await reservationService.getReservationById(id);

    if (!reservation) {
      return res.status(404).json({
        error: "Reservation not found",
      });
    }

    return res.json(reservation);
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to get reservation"
    );
  }
};

export const createReservation = async (req, res) => {
  try {
    const { userId, unitId, startAt, endAt } = req.body;

    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      !Number.isInteger(unitId) ||
      unitId <= 0 ||
      !isValidDate(startAt) ||
      !isValidDate(endAt) ||
      !validatePeriod(startAt, endAt)
    ) {
      return res.status(400).json({
        error: "Invalid reservation data",
      });
    }

    const reservation =
      await reservationService.createReservation({
        userId,
        unitId,
        startAt: new Date(startAt),
        endAt: new Date(endAt),
      });

    return res.status(201).json(reservation);
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to create reservation"
    );
  }
};

export const updateReservation = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "Invalid reservation ID",
      });
    }

    const { startAt, endAt, status } = req.body;
    const data = {};

    if (startAt !== undefined) {
      if (!isValidDate(startAt)) {
        return res.status(400).json({
          error: "Invalid start date",
        });
      }

      data.startAt = new Date(startAt);
    }

    if (endAt !== undefined) {
      if (!isValidDate(endAt)) {
        return res.status(400).json({
          error: "Invalid end date",
        });
      }

      data.endAt = new Date(endAt);
    }

    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          error: "Invalid reservation status",
        });
      }

      data.status = status;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        error: "No valid data provided",
      });
    }

    // Перевіряємо існування бронювання та можливість зміни дат.
    if (data.startAt !== undefined || data.endAt !== undefined) {
      const current =
        await reservationService.getReservationById(id);

    if (!current) {
      return res.status(404).json({
        error: "Reservation not found",
      });
    }

    if (current.status !== "PENDING") {
      return res.status(409).json({
        error: "Only pending reservations can have their dates changed",
        code: "RESERVATION_PERIOD_LOCKED",
      });
    }

    const finalStartAt = data.startAt ?? current.startAt;
    const finalEndAt = data.endAt ?? current.endAt;

    if (!validatePeriod(finalStartAt, finalEndAt)) {
      return res.status(400).json({
        error: "End date must be later than start date",
      });
    }
  }

    const reservation =
      await reservationService.updateReservation(id, data);

    return res.json(reservation);
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to update reservation"
    );
  }
};

export const deleteReservation = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "Invalid reservation ID",
      });
    }

    await reservationService.deleteReservation(id);

    return res.status(204).send();
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to delete reservation"
    );
  }
};
