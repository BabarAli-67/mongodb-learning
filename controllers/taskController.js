const Task = require("../models/Task");

const ownerPopulateFields = "_id name username";

function sendTaskError(error, res, fallbackMessage) {
  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map(function (err) {
      return {
        field: err.path,
        message: err.message,
      };
    });

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors,
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid task ID",
      errors: [
        {
          field: "id",
          message: "Invalid task ID format",
        },
      ],
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate task for this owner",
      errors: [
        {
          field: "owner/title",
          message: "A task with this title already exists for this owner",
        },
      ],
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
    errors: [],
  });
}

async function createTask(req, res) {
  try {
    if (!req.body.owner) {
      return res.status(400).json({
        success: false,
        message: "Task owner is required",
        errors: [
          {
            field: "owner",
            message: "Task owner is required",
          },
        ],
      });
    }

    const task = await Task.create(req.body);
    res.status(201).json(task);
  } catch (error) {
    sendTaskError(error, res, "Failed to create task");
  }
}

async function getAllTasks(req, res) {
  try {
    const tasks = await Task.find().populate({
      path: "owner",
      select: ownerPopulateFields,
    });
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ message: "Failed to get tasks", error: error.message });
  }
}

async function getSingleTask(req, res) {
  try {
    const task = await Task.findById(req.params.id).populate({
      path: "owner",
      select: ownerPopulateFields,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json(task);
  } catch (error) {
    res.status(500).json({ message: "Failed to get task", error: error.message });
  }
}

async function updateTask(req, res) {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json(task);
  } catch (error) {
    sendTaskError(error, res, "Failed to update task");
  }
}

async function deleteTask(req, res) {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json({ message: "Task deleted successfully", task: task });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete task", error: error.message });
  }
}

module.exports = {
  createTask: createTask,
  getAllTasks: getAllTasks,
  getSingleTask: getSingleTask,
  updateTask: updateTask,
  deleteTask: deleteTask,
};
