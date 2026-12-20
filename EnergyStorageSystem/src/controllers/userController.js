import * as userService from "../services/userService.js";

const validRoles = [
  "STUDENT",
  "LECTURER",
  "LAB_STAFF",
  "ADMIN",
];

const isValidId = (id) => {
  return Number.isInteger(id) && id > 0;
};

export const getUsers = async (req, res) => {
  try {
    const users = await userService.getAllUsers();
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to get users" });
  }
};

export const getUser = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const user = await userService.getUserById(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to get user" });
  }
};

export const createUser = async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body;

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: "Invalid user data. Password must contain at least 8 characters.",
      });
    }

    if (role !== undefined && !validRoles.includes(role)) {
      return res.status(400).json({ error: "Invalid user role" });
    }

    const user = await userService.createUser({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
    });

    res.status(201).json(user);
  } catch (error) {
    console.error(error);

    if (error.code === "P2002") {
      return res.status(409).json({
        error: "Email already exists",
      });
    }

    res.status(500).json({ error: "Failed to create user" });
  }
};

export const updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const { fullName, email, password, role } = req.body;
    const data = {};

    if (fullName !== undefined) {
      if (typeof fullName !== "string" || !fullName.trim()) {
        return res.status(400).json({ error: "Invalid full name" });
      }
      data.fullName = fullName.trim();
    }

    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        return res.status(400).json({ error: "Invalid email" });
      }
      data.email = email.trim().toLowerCase();
    }

    if (password !== undefined) {
      if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({
          error: "Password must contain at least 8 characters",
        });
      }
      data.password = password;
    }

    if (role !== undefined) {
      if (!validRoles.includes(role)) {
        return res.status(400).json({ error: "Invalid user role" });
      }
      data.role = role;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: "No valid data provided" });
    }

    const user = await userService.updateUser(id, data);
    res.json(user);
  } catch (error) {
    console.error(error);

    if (error.code === "P2025") {
      return res.status(404).json({ error: "User not found" });
    }

    if (error.code === "P2002") {
      return res.status(409).json({ error: "Email already exists" });
    }

    res.status(500).json({ error: "Failed to update user" });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    await userService.deleteUser(id);

    res.status(204).send();
  } catch (error) {
    console.error(error);

    if (error.code === "P2025") {
      return res.status(404).json({ error: "User not found" });
    }

    if (error.code === "P2003") {
      return res.status(409).json({
        error: "Cannot delete user because related records exist",
      });
    }

    res.status(500).json({ error: "Failed to delete user" });
  }
};
