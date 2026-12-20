import generateTelemetry from "./generators/telemetryGenerator.js";
import processTelemetry from "./services/telemetryProcessor.js";
import sendTelemetry from "./services/apiClient.js";
import logger from "./utils/logger.js";

import deviceConfig, {
  validateDeviceConfig,
} from "./config/deviceConfig.js";

let isRunning = false;
let intervalId = null;

// Один цикл генерації та передавання телеметрії
const runTelemetryCycle = async () => {
  try {
    // Генерація показників
    const telemetry = generateTelemetry();

    logger.info("Згенеровано показники телеметрії", telemetry);

    // Обробка показників
    const processedTelemetry = processTelemetry(telemetry);

    logger.info(
      `Стан накопичувача: ${processedTelemetry.status}`,
      {
        averageTemperature: processedTelemetry.averageTemperature,
        averageVoltage: processedTelemetry.averageVoltage,
      }
    );

    // Передавання телеметрії на сервер
    const result = await sendTelemetry(processedTelemetry);

    if (result.success) {
      logger.info("Телеметрію успішно передано на сервер", result.data);
    } else {
      logger.error("Помилка передавання телеметрії", result.error);
    }
  } catch (error) {
    logger.error("Помилка циклу обробки телеметрії", error.message);
  }
};

// Запуск IoT-клієнта
const startClient = async () => {
  if (isRunning) {
    logger.warn("IoT-клієнт уже запущено");
    return;
  }

  // Перевірка конфігурації
  const validation = validateDeviceConfig(deviceConfig);

  if (!validation.valid) {
    logger.error("Помилки конфігурації IoT-клієнта:");

    validation.errors.forEach((error) => {
      logger.error(error);
    });

    return;
  }

  isRunning = true;

  logger.info("Конфігурацію IoT-клієнта перевірено успішно");
  logger.info("IoT-клієнт запущено");
  logger.info(`Ідентифікатор накопичувача: ${deviceConfig.unitId}`);
  logger.info(`Інтервал передавання: ${deviceConfig.intervalMs} мс`);

  // Виконуємо перший цикл одразу
  await runTelemetryCycle();

  // Повторюємо цикл через заданий інтервал
  if (isRunning) {
    intervalId = setInterval(() => {
      if (isRunning) {
        runTelemetryCycle();
      }
    }, deviceConfig.intervalMs);
  }
};

// Зупинка IoT-клієнта
const stopClient = () => {
  if (!isRunning) {
    return;
  }

  isRunning = false;

  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }

  logger.info("IoT-клієнт зупинено");
};

// Обробка сигналів завершення роботи
process.on("SIGINT", stopClient);
process.on("SIGTERM", stopClient);

// Запуск симулятора
startClient();
