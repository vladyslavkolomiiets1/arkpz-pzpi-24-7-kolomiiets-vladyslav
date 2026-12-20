import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";

const userFields = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  createdAt: true,
};

export const getAllUsers = async () => {
  return prisma.user.findMany({
    select: userFields,
    orderBy: { id: "asc" },
  });
};

export const getUserById = async (id) => {
  return prisma.user.findUnique({
    where: { id },
    select: userFields,
  });
};

export const createUser = async (data) => {
  const passwordHash = await bcrypt.hash(data.password, 10);

  return prisma.user.create({
    data: {
      fullName: data.fullName,
      email: data.email,
      passwordHash,
      role: data.role || "STUDENT",
    },
    select: userFields,
  });
};

export const updateUser = async (id, data) => {
  const updateData = {};

  if (data.fullName !== undefined) {
    updateData.fullName = data.fullName;
  }

  if (data.email !== undefined) {
    updateData.email = data.email;
  }

  if (data.role !== undefined) {
    updateData.role = data.role;
  }

  if (data.password !== undefined) {
    updateData.passwordHash = await bcrypt.hash(data.password, 10);
  }

  return prisma.user.update({
    where: { id },
    data: updateData,
    select: userFields,
  });
};

export const deleteUser = async (id) => {
  return prisma.user.delete({
    where: { id },
    select: userFields,
  });
};
