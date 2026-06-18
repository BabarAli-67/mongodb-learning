const mongoose = require("mongoose");
const {
  getGlobalTaskStats,
  getUserTaskStats,
  getTasksGroupedByStatus,
  getTopActiveUsers,
} = require("../services/analyticsService");

function sendAnalyticsError(res, fallbackMessage, error) {
  return res.status(500).json({
    success: false,
    message: fallbackMessage,
    error: error.message,
  });
}

async function getGlobalStats(req, res) {
  try {
    const stats = await getGlobalTaskStats();

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return sendAnalyticsError(res, "Failed to get global task statistics", error);
  }
}

async function getUserStats(req, res) {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const stats = await getUserTaskStats(userId);

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return sendAnalyticsError(res, "Failed to get user task statistics", error);
  }
}

async function getStatusBreakdown(req, res) {
  try {
    const breakdown = await getTasksGroupedByStatus();

    return res.status(200).json({
      success: true,
      data: breakdown,
    });
  } catch (error) {
    return sendAnalyticsError(res, "Failed to get task status analytics", error);
  }
}

async function getMostActiveUsers(req, res) {
  try {
    const activeUsers = await getTopActiveUsers();

    return res.status(200).json({
      success: true,
      data: activeUsers,
    });
  } catch (error) {
    return sendAnalyticsError(res, "Failed to get active user analytics", error);
  }
}

module.exports = {
  getGlobalStats: getGlobalStats,
  getUserStats: getUserStats,
  getStatusBreakdown: getStatusBreakdown,
  getMostActiveUsers: getMostActiveUsers,
};