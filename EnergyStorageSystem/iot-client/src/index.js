import generateTelemetry from "./generators/telemetryGenerator.js";
import processTelemetry from "./services/telemetryProcessor.js";
import sendTelemetry from "./services/apiClient.js";
import logger from "./utils/logger.js";

import {
  createDeviceConfig,
  validateDeviceConfig,
  DEVICE_SYNC_INTERVAL,
} from "./config/deviceConfig.js";

const intervalIds = new Map();

let isRunning = false;
let syncIntervalId = null;
let isSyncing = false;

// Один цикл генерації та передавання телеметрії
const runTelemetryCycle = async (deviceConfig) => {
  try {
    const telemetry = generateTelemetry(deviceConfig);

    logger.info(
      `Згенеровано показники для накопичувача ${deviceConfig.unitId}`,
      telemetry
    );

    const processedTelemetry = processTelemetry(
      telemetry,
      deviceConfig
    );

    logger.info(
      `Стан накопичувача ${deviceConfig.unitId}: ${processedTelemetry.status}`,
      {
        averageTemperature: processedTelemetry.averageTemperature,
        averageVoltage: processedTelemetry.averageVoltage,
      }
    );

    const result = await sendTelemetry(
      processedTelemetry,
      deviceConfig
    );

    if (result.success) {
      logger.info(
        `Телеметрію накопичувача ${deviceConfig.unitId} успішно передано на сервер`,
        result.data
      );
    } else {
      logger.error(
        `Помилка передавання телеметрії накопичувача ${deviceConfig.unitId}`,
        result.error
      );
    }
  } catch (error) {
    logger.error(
      `Помилка циклу накопичувача ${deviceConfig.unitId}`,
      error.message
    );
  }
};

// Запуск телеметрії для нового пристрою
const startDevice = (unit) => {
  const deviceConfig = createDeviceConfig(unit);
  const validation = validateDeviceConfig(deviceConfig);

  if (!validation.valid) {
    logger.error(
      `Некоректна конфігурація накопичувача ${unit.id}`
    );

    validation.errors.forEach((error) => {
      logger.error(error);
    });

    return;
  }

  logger.info(
    `Підключено новий накопичувач ${unit.id} (${unit.inventoryCode})`
  );

  // Перший цикл виконується одразу
  runTelemetryCycle(deviceConfig);

  const intervalId = setInterval(() => {
    if (isRunning) {
      runTelemetryCycle(deviceConfig);
    }
  }, deviceConfig.intervalMs);

  intervalIds.set(unit.id, intervalId);
};

// Відключення видаленого пристрою
const stopDevice = (unitId) => {
  const intervalId = intervalIds.get(unitId);

  if (intervalId) {
    clearInterval(intervalId);
    intervalIds.delete(unitId);

    logger.info(
      `Накопичувач ${unitId} відключено від IoT-клієнта`
    );
  }
};

// Синхронізація пристроїв із сервером
const syncDevices = async () => {
  if (!isRunning || isSyncing) {
    return;
  }

  isSyncing = true;

  try {
    const apiUrl =
      process.env.API_URL || "http://localhost:3000/api/telemetry";

    const unitsUrl = apiUrl.replace(
      /\/telemetry\/?$/,
      "/units"
    );

    const response = await fetch(unitsUrl);

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const units = await response.json();

    if (!Array.isArray(units)) {
      throw new Error("Некоректна відповідь сервера");
    }

    const currentUnitIds = new Set(
      units.map((unit) => unit.id)
    );

    // Запуск телеметрії для нових пристроїв
    for (const unit of units) {
      if (!intervalIds.has(unit.id)) {
        startDevice(unit);
      }
    }

    // Відключення видалених пристроїв
    for (const unitId of intervalIds.keys()) {
      if (!currentUnitIds.has(unitId)) {
        stopDevice(unitId);
      }
    }

    logger.info(
      `Синхронізація завершена. Пристроїв у базі: ${units.length}`
    );
  } catch (error) {
    logger.error(
      "Помилка синхронізації пристроїв",
      error.message
    );
  } finally {
    isSyncing = false;
  }
};

// Запуск IoT-клієнта
const startClient = async () => {
  if (isRunning) {
    logger.warn("IoT-клієнт уже запущено");
    return;
  }

  isRunning = true;

  logger.info("IoT-клієнт запущено");
  logger.info(
    `Інтервал синхронізації: ${DEVICE_SYNC_INTERVAL} мс`
  );

  await syncDevices();

  syncIntervalId = setInterval(
    syncDevices,
    DEVICE_SYNC_INTERVAL
  );
};

// Зупинка IoT-клієнта
const stopClient = () => {
  if (!isRunning) {
    return;
  }

  isRunning = false;

  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
  }

  for (const unitId of intervalIds.keys()) {
    stopDevice(unitId);
  }

  logger.info("IoT-клієнт зупинено");
};

// Обробка сигналів завершення роботи
process.on("SIGINT", stopClient);
process.on("SIGTERM", stopClient);

// Запуск симулятора
startClient();
