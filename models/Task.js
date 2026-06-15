const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      unique: [true, "A task with this title already exists"],
      trim: true,
      minlength: [1, "Task title cannot be empty"],
      maxlength: [100, "Task title cannot exceed 100 characters"],
      cast: false,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
      cast: false,
      validate: {
        validator: function (v) {
          return v !== null;
        },
        message: "Description cannot be null",
      },
    },
    status: {
      type: String,
      default: "pending",
      trim: true,
      enum: {
        values: ["pending", "in-progress", "completed"],
        message:
          "{VALUE} is not a valid status. Allowed values: pending, in-progress, completed",
      },
      cast: false,
    },
  },
  {
    strict: "throw",
  }
);

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
