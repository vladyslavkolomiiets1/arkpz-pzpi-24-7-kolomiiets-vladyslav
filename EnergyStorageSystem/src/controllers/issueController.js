import * as issueService from "../services/issueService.js";

const isValidId = (id) => {
  return Number.isInteger(id) && id > 0;
};

const isValidDate = (value) => {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    !Number.isNaN(Date.parse(value))
  );
};

const handleError = (res, error, defaultMessage) => {
  console.error(error);

  if (error.status) {
    return res.status(error.status).json({
      error: error.message,
      code: error.code,
    });
  }

  if (error.code === "P2003") {
    return res.status(409).json({
      error: "Related records prevent this operation",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      error: "Related record not found",
    });
  }

  return res.status(500).json({
    error: defaultMessage,
  });
};

export const getIssues = async (req, res) => {
  try {
    const issues = await issueService.getAllIssues();
    return res.json(issues);
  } catch (error) {
    return handleError(res, error, "Failed to get issue records");
  }
};

export const getIssue = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "Invalid issue ID",
      });
    }

    const issue = await issueService.getIssueById(id);

    if (!issue) {
      return res.status(404).json({
        error: "Issue record not found",
      });
    }

    return res.json(issue);
  } catch (error) {
    return handleError(res, error, "Failed to get issue record");
  }
};

export const createIssue = async (req, res) => {
  try {
    const { reservationId, issuerId, dueAt } = req.body;

    if (
      !Number.isInteger(reservationId) ||
      reservationId <= 0 ||
      !Number.isInteger(issuerId) ||
      issuerId <= 0 ||
      !isValidDate(dueAt)
    ) {
      return res.status(400).json({
        error: "Invalid issue data",
      });
    }

    const issue = await issueService.createIssue({
      reservationId,
      issuerId,
      dueAt: new Date(dueAt),
    });

    return res.status(201).json(issue);
  } catch (error) {
    return handleError(res, error, "Failed to create issue record");
  }
};

export const returnUnit = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "Invalid issue ID",
      });
    }

    const issue = await issueService.returnIssue(id);

    return res.json(issue);
  } catch (error) {
    return handleError(res, error, "Failed to return energy storage unit");
  }
};
