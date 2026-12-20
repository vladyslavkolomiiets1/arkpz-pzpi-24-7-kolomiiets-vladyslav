import deviceConfig from "../config/deviceConfig.js";

// Генерація випадкового числа в заданому діапазоні
const randomValue = (min, max, decimals = 1) => {
  const value = Math.random() * (max - min) + min;

  return Number(value.toFixed(decimals));
};

// Генерація показників температури та напруги
const generateTelemetry = () => {
  const temperatureC = randomValue(
    deviceConfig.temperature.min,
    deviceConfig.temperature.max
  );

  const voltageV = randomValue(
    deviceConfig.voltage.min,
    deviceConfig.voltage.max
  );

  return {
    unitId: deviceConfig.unitId,
    temperatureC,
    voltageV,
    recordedAt: new Date().toISOString(),
  };
};

export default generateTelemetry;
