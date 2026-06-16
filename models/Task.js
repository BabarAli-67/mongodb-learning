const mongoose = require("mongoose");

const { Schema } = mongoose;

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: [1, "Task title cannot be empty"],
      maxlength: [100, "Task title cannot exceed 100 characters"],
      cast: false,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task owner is required"],
      index: true,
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

taskSchema.index({ owner: 1, title: 1 }, { unique: true });

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;
