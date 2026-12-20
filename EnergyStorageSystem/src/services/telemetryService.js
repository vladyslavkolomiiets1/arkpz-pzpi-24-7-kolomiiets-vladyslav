import prisma from "../config/prisma.js";

const telemetryDetails = {
  id: true,
  unitId: true,
  temperatureC: true,
  voltageV: true,
  recordedAt: true,
  unit: {
    select: {
      id: true,
      inventoryCode: true,
      model: true,
    },
  },
};

export const getAllTelemetry = async () => {
  return prisma.telemetryReading.findMany({
    select: telemetryDetails,
    orderBy: { recordedAt: "desc" },
  });
};

export const getTelemetryById = async (id) => {
  return prisma.telemetryReading.findUnique({
    where: { id },
    select: telemetryDetails,
  });
};

export const createTelemetry = async (data) => {
  return prisma.telemetryReading.create({
    data: {
      unitId: data.unitId,
      temperatureC: data.temperatureC,
      voltageV: data.voltageV,
    },
    select: telemetryDetails,
  });
};
