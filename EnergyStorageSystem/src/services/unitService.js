import prisma from "../config/prisma.js";

export const getAllUnits = async () => {
  return prisma.energyStorageUnit.findMany({
    orderBy: { id: "asc" },
  });
};

export const getUnitById = async (id) => {
  return prisma.energyStorageUnit.findUnique({
    where: { id },
  });
};

export const createUnit = async (data) => {
  return prisma.energyStorageUnit.create({
    data,
  });
};

export const updateUnit = async (id, data) => {
  return prisma.energyStorageUnit.update({
    where: { id },
    data,
  });
};

export const deleteUnit = async (id) => {
  return prisma.energyStorageUnit.delete({
    where: { id },
  });
};
