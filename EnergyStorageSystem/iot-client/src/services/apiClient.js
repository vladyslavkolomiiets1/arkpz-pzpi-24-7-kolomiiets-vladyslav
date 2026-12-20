import deviceConfig from "../config/deviceConfig.js";

// Передавання телеметрії на сервер
const sendTelemetry = async (telemetry) => {
  try {
    const response = await fetch(deviceConfig.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        unitId: telemetry.unitId,
        temperatureC: telemetry.temperatureC,
        voltageV: telemetry.voltageV,
      }),
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw new Error(
        responseData.error || `HTTP error: ${response.status}`
      );
    }

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

export default sendTelemetry;
