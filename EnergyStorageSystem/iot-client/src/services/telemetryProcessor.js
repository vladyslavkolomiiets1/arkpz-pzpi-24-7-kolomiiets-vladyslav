import deviceConfig from "../config/deviceConfig.js";

// Зберігання останніх п'яти вимірювань
const telemetryHistory = [];

const HISTORY_LIMIT = 5;

// Розрахунок середнього значення
const calculateAverage = (values) => {
  const sum = values.reduce((total, value) => total + value, 0);

  return Number((sum / values.length).toFixed(2));
};

// Визначення стану накопичувача
const determineStatus = (temperatureC, voltageV) => {
  const { temperature, voltage } = deviceConfig;

  // Перевірка критичних показників
  if (
    temperatureC >= temperature.critical ||
    voltageV < voltage.min ||
    voltageV > voltage.max
  ) {
    return "CRITICAL";
  }

  // Перевірка попереджувальних показників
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
const processTelemetry = (telemetry) => {
  if (
    !telemetry ||
    !Number.isFinite(telemetry.temperatureC) ||
    !Number.isFinite(telemetry.voltageV)
  ) {
    throw new Error("Invalid telemetry data for processing");
  }

  // Додаємо нове вимірювання до історії
  telemetryHistory.push({
    temperatureC: telemetry.temperatureC,
    voltageV: telemetry.voltageV,
  });

  // Залишаємо тільки останні п'ять вимірювань
  if (telemetryHistory.length > HISTORY_LIMIT) {
    telemetryHistory.shift();
  }

  // Розраховуємо середні значення
  const averageTemperature = calculateAverage(
    telemetryHistory.map((item) => item.temperatureC)
  );

  const averageVoltage = calculateAverage(
    telemetryHistory.map((item) => item.voltageV)
  );

  // Визначаємо стан за поточними показниками
  const status = determineStatus(
    telemetry.temperatureC,
    telemetry.voltageV
  );

  return {
    ...telemetry,
    averageTemperature,
    averageVoltage,
    status,
  };
};

export default processTelemetry;
