const mongoose = require("mongoose");
const Task = require("../models/Task");

function buildCompletionRate(totalTasks, completedTasks) {
  if (!totalTasks) {
    return 0;
  }

  return (completedTasks / totalTasks) * 100;
}

async function getGlobalTaskStats() {
  const results = await Task.aggregate([
    // Count all tasks and split them by status in a single pass.
    {
      $group: {
        _id: null,
        totalTasks: { $sum: 1 },
        completedTasks: {
          $sum: {
            $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
          },
        },
        pendingTasks: {
          $sum: {
            $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
          },
        },
      },
    },
    // Remove the group key and compute the completion percentage.
    {
      $project: {
        _id: 0,
        totalTasks: 1,
        completedTasks: 1,
        pendingTasks: 1,
        completionRate: {
          $cond: [
            { $gt: ["$totalTasks", 0] },
            { $multiply: [{ $divide: ["$completedTasks", "$totalTasks"] }, 100] },
            0,
          ],
        },
      },
    },
  ]);

  if (results.length === 0) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      completionRate: 0,
    };
  }

  return results[0];
}

async function getUserTaskStats(userId) {
  const ownerId = new mongoose.Types.ObjectId(userId);

  const results = await Task.aggregate([
    // Narrow the pipeline to tasks owned by the requested user.
    {
      $match: {
        owner: ownerId,
      },
    },
    // Count the user's tasks and split them by status.
    {
      $group: {
        _id: "$owner",
        totalTasks: { $sum: 1 },
        completedTasks: {
          $sum: {
            $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
          },
        },
        pendingTasks: {
          $sum: {
            $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
          },
        },
      },
    },
    // Shape the response and compute the completion percentage.
    {
      $project: {
        _id: 0,
        userId: { $toString: "$_id" },
        totalTasks: 1,
        completedTasks: 1,
        pendingTasks: 1,
        completionRate: {
          $cond: [
            { $gt: ["$totalTasks", 0] },
            { $multiply: [{ $divide: ["$completedTasks", "$totalTasks"] }, 100] },
            0,
          ],
        },
      },
    },
  ]);

  if (results.length === 0) {
    return {
      userId: userId,
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      completionRate: 0,
    };
  }

  return results[0];
}

async function getTasksGroupedByStatus() {
  return Task.aggregate([
    // Group every task by its current status.
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
    // Present a clean analytics payload.
    {
      $project: {
        _id: 0,
        status: "$_id",
        count: 1,
      },
    },
    // Sort by highest volume first, then status for stable output.
    {
      $sort: {
        count: -1,
        status: 1,
      },
    },
  ]);
}

async function getTopActiveUsers() {
  return Task.aggregate([
    // Group tasks by owner so each owner becomes a single analytics row.
    {
      $group: {
        _id: "$owner",
        taskCount: { $sum: 1 },
      },
    },
    // Convert the owner ObjectId into a string for a consistent API response.
    {
      $project: {
        _id: 0,
        userId: { $toString: "$_id" },
        taskCount: 1,
      },
    },
    // Rank users from most active to least active.
    {
      $sort: {
        taskCount: -1,
        userId: 1,
      },
    },
  ]);
}

module.exports = {
  getGlobalTaskStats: getGlobalTaskStats,
  getUserTaskStats: getUserTaskStats,
  getTasksGroupedByStatus: getTasksGroupedByStatus,
  getTopActiveUsers: getTopActiveUsers,
  buildCompletionRate: buildCompletionRate,
};