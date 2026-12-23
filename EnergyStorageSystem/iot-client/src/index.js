import generateTelemetry from "./generators/telemetryGenerator.js";
import processTelemetry from "./services/telemetryProcessor.js";
import sendTelemetry from "./services/apiClient.js";
import logger from "./utils/logger.js";

import {
  deviceConfigs,
  validateDeviceConfig,
} from "./config/deviceConfig.js";

let isRunning = false;
const intervalIds = new Map();

// Один цикл генерації та передавання телеметрії для конкретного пристрою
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

// Запуск IoT-клієнта
const startClient = async () => {
  if (isRunning) {
    logger.warn("IoT-клієнт уже запущено");
    return;
  }

  // Перевірка конфігурацій усіх пристроїв
  let hasErrors = false;

  for (const deviceConfig of deviceConfigs) {
    const validation = validateDeviceConfig(deviceConfig);

    if (!validation.valid) {
      hasErrors = true;

      logger.error(
        `Помилки конфігурації накопичувача ${deviceConfig.unitId}:`
      );

      validation.errors.forEach((error) => {
        logger.error(error);
      });
    }
  }

  if (hasErrors) {
    return;
  }

  isRunning = true;

  logger.info("Конфігурації IoT-пристроїв перевірено успішно");
  logger.info(`Кількість пристроїв: ${deviceConfigs.length}`);
  logger.info("IoT-клієнт запущено");

  // Запуск окремого циклу для кожного пристрою
  for (const deviceConfig of deviceConfigs) {
    logger.info(
      `Накопичувач ${deviceConfig.unitId}: інтервал ${deviceConfig.intervalMs} мс`
    );

    // Перший цикл виконується одразу
    runTelemetryCycle(deviceConfig);

    const intervalId = setInterval(() => {
      if (isRunning) {
        runTelemetryCycle(deviceConfig);
      }
    }, deviceConfig.intervalMs);

    intervalIds.set(deviceConfig.unitId, intervalId);
  }
};

// Зупинка IoT-клієнта
const stopClient = () => {
  if (!isRunning) {
    return;
  }

  isRunning = false;

  for (const intervalId of intervalIds.values()) {
    clearInterval(intervalId);
  }

  intervalIds.clear();

  logger.info("IoT-клієнт зупинено");
};

// Обробка сигналів завершення роботи
process.on("SIGINT", stopClient);
process.on("SIGTERM", stopClient);

// Запуск симулятора
startClient();
