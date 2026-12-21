const deviceConfig = {
  // Ідентифікатор накопичувача в базі даних
  unitId: 1,

  // Інтервал генерації телеметрії (мс)
  intervalMs: 5000,

  // Налаштування температури
  temperature: {
    min: 20,
    max: 55,
    warning: 40,
    critical: 50,
  },

  // Налаштування напруги
  voltage: {
    min: 190,
    max: 250,
    warningMin: 210,
    warningMax: 230,
  },

  // Адреса REST API
  apiUrl:
  process.env.API_URL || "http://localhost:3000/api/telemetry",
};

// Перевірка конфігурації IoT-клієнта
export const validateDeviceConfig = (config) => {
  const errors = [];

  // Перевірка ідентифікатора накопичувача
  if (!Number.isInteger(config.unitId) || config.unitId <= 0) {
    errors.push("unitId повинен бути додатним цілим числом");
  }

  // Перевірка інтервалу генерації
  if (!Number.isInteger(config.intervalMs) || config.intervalMs <= 0) {
    errors.push("intervalMs повинен бути додатним цілим числом");
  }

  // Перевірка налаштувань температури
  const { temperature, voltage } = config;

  if (
    !temperature ||
    !Number.isFinite(temperature.min) ||
    !Number.isFinite(temperature.max) ||
    !Number.isFinite(temperature.warning) ||
    !Number.isFinite(temperature.critical)
  ) {
    errors.push("Некоректні параметри температури");
  } else {
    if (
      !(
        temperature.min <
        temperature.warning &&
        temperature.warning <
        temperature.critical &&
        temperature.critical <
        temperature.max
      )
    ) {
      errors.push("Некоректний порядок температурних порогів");
    }
  }

  // Перевірка налаштувань напруги
  if (
    !voltage ||
    !Number.isFinite(voltage.min) ||
    !Number.isFinite(voltage.max) ||
    !Number.isFinite(voltage.warningMin) ||
    !Number.isFinite(voltage.warningMax)
  ) {
    errors.push("Некоректні параметри напруги");
  } else {
    if (
      !(
        voltage.min <
        voltage.warningMin &&
        voltage.warningMin <
        voltage.warningMax &&
        voltage.warningMax <
        voltage.max
      )
    ) {
      errors.push("Некоректний порядок порогів напруги");
    }
  }

  // Перевірка адреси API
  try {
    const url = new URL(config.apiUrl);

    if (!["http:", "https:"].includes(url.protocol)) {
      errors.push("API URL повинен використовувати HTTP або HTTPS");
    }
  } catch {
    errors.push("Некоректна адреса API");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

export default deviceConfig;
