import * as telemetryService from "../services/telemetryService.js";

const isValidId = (id) => {
  return Number.isInteger(id) && id > 0;
};

export const getTelemetry = async (req, res) => {
  try {
    const readings = await telemetryService.getAllTelemetry();
    res.json(readings);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to get telemetry",
    });
  }
};

export const getTelemetryById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "Invalid telemetry ID",
      });
    }

    const reading = await telemetryService.getTelemetryById(id);

    if (!reading) {
      return res.status(404).json({
        error: "Telemetry record not found",
      });
    }

    res.json(reading);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to get telemetry record",
    });
  }
};

export const createTelemetry = async (req, res) => {
  try {
    const { unitId, temperatureC, voltageV } = req.body;

    if (
      !Number.isInteger(unitId) ||
      unitId <= 0 ||
      typeof temperatureC !== "number" ||
      !Number.isFinite(temperatureC) ||
      typeof voltageV !== "number" ||
      !Number.isFinite(voltageV) ||
      voltageV <= 0
    ) {
      return res.status(400).json({
        error: "Invalid telemetry data",
      });
    }

    const reading = await telemetryService.createTelemetry({
      unitId,
      temperatureC,
      voltageV,
    });

    res.status(201).json(reading);
  } catch (error) {
    console.error(error);

    if (error.code === "P2003") {
      return res.status(400).json({
        error: "Energy storage unit does not exist",
      });
    }

    res.status(500).json({
      error: "Failed to create telemetry record",
    });
  }
};
