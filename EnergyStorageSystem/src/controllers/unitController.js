import * as unitService from "../services/unitService.js";

export const getUnits = async (req, res) => {
  try {
    const units = await unitService.getAllUnits();
    res.json(units);
  } catch (error) {
    res.status(500).json({ error: "Failed to get units" });
  }
};

export const getUnit = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    const unit = await unitService.getUnitById(id);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    res.json(unit);
  } catch (error) {
    res.status(500).json({ error: "Failed to get unit" });
  }
};

export const createUnit = async (req, res) => {
  try {
    const { inventoryCode, model, capacityWh, voltageV } = req.body;

    if (
      !inventoryCode ||
      !model ||
      !Number.isFinite(capacityWh) ||
      capacityWh <= 0 ||
      !Number.isFinite(voltageV) ||
      voltageV <= 0
    ) {
      return res.status(400).json({
        error: "Invalid unit data",
      });
    }

    const unit = await unitService.createUnit({
      inventoryCode,
      model,
      capacityWh,
      voltageV,
    });

    res.status(201).json(unit);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        error: "Inventory code already exists",
      });
    }

    res.status(500).json({ error: "Failed to create unit" });
  }
};

export const updateUnit = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    const { inventoryCode, model, capacityWh, voltageV, status } = req.body;

    const data = {};

    if (inventoryCode !== undefined) data.inventoryCode = inventoryCode;
    if (model !== undefined) data.model = model;
    if (capacityWh !== undefined) data.capacityWh = capacityWh;
    if (voltageV !== undefined) data.voltageV = voltageV;
    if (status !== undefined) data.status = status;

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: "No data provided" });
    }

    if (
      (data.capacityWh !== undefined &&
        (!Number.isFinite(data.capacityWh) || data.capacityWh <= 0)) ||
      (data.voltageV !== undefined &&
        (!Number.isFinite(data.voltageV) || data.voltageV <= 0))
    ) {
      return res.status(400).json({ error: "Invalid numeric values" });
    }

    const unit = await unitService.updateUnit(id, data);
    res.json(unit);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Unit not found" });
    }

    if (error.code === "P2002") {
      return res.status(409).json({ error: "Inventory code already exists" });
    }

    res.status(500).json({ error: "Failed to update unit" });
  }
};

export const deleteUnit = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    await unitService.deleteUnit(id);
    res.status(204).send();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Unit not found" });
    }

    res.status(500).json({ error: "Failed to delete unit" });
  }
};
