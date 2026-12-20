const getTimestamp = () => {
  return new Date().toLocaleString("uk-UA");
};

// Інформаційне повідомлення
const info = (message, data = null) => {
  console.log(`[${getTimestamp()}] [INFO] ${message}`);

  if (data !== null) {
    console.log(data);
  }
};

// Попередження
const warn = (message, data = null) => {
  console.warn(`[${getTimestamp()}] [WARNING] ${message}`);

  if (data !== null) {
    console.warn(data);
  }
};

// Повідомлення про помилку
const error = (message, details = null) => {
  console.error(`[${getTimestamp()}] [ERROR] ${message}`);

  if (details !== null) {
    console.error(details);
  }
};

const logger = {
  info,
  warn,
  error,
};

export default logger;
