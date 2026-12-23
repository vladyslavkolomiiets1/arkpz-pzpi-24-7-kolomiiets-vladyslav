const telemetryHistories = new Map();

const HISTORY_LIMIT = 5;

// Розрахунок середнього значення
const calculateAverage = (values) => {
  const sum = values.reduce((total, value) => total + value, 0);

  return Number((sum / values.length).toFixed(2));
};

// Визначення стану накопичувача
const determineStatus = (temperatureC, voltageV, deviceConfig) => {
  const { temperature, voltage } = deviceConfig;

  if (
    temperatureC >= temperature.critical ||
    voltageV < voltage.min ||
    voltageV > voltage.max
  ) {
    return "CRITICAL";
  }

  if (
    temperatureC >= temperature.warning ||
    voltageV < voltage.warningMin ||
    voltageV > voltage.warningMax
  ) {
    return "WARNING";
  }

  return "NORMAL";
};

// Обробка одного вимірювання
const processTelemetry = (telemetry, deviceConfig) => {
  if (
    !telemetry ||
    !Number.isFinite(telemetry.temperatureC) ||
    !Number.isFinite(telemetry.voltageV)
  ) {
    throw new Error("Invalid telemetry data for processing");
  }

  const unitId = deviceConfig.unitId;

  // Отримуємо або створюємо історію конкретного накопичувача
  if (!telemetryHistories.has(unitId)) {
    telemetryHistories.set(unitId, []);
  }

  const telemetryHistory = telemetryHistories.get(unitId);

  telemetryHistory.push({
    temperatureC: telemetry.temperatureC,
    voltageV: telemetry.voltageV,
  });

  if (telemetryHistory.length > HISTORY_LIMIT) {
    telemetryHistory.shift();
  }

  const averageTemperature = calculateAverage(
    telemetryHistory.map((item) => item.temperatureC)
  );

  const averageVoltage = calculateAverage(
    telemetryHistory.map((item) => item.voltageV)
  );

  const status = determineStatus(
    telemetry.temperatureC,
    telemetry.voltageV,
    deviceConfig
  );

  return {
    ...telemetry,
    averageTemperature,
    averageVoltage,
    status,
  };
};

export default processTelemetry;
