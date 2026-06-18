const express = require("express");
const {
  getGlobalStats,
  getUserStats,
  getStatusBreakdown,
  getMostActiveUsers,
} = require("../controllers/analyticsController");
const { getIndexReport } = require("../controllers/performanceController");

const router = express.Router();

router.get("/global/task-stats", getGlobalStats);
router.get("/users/:userId/task-stats", getUserStats);
router.get("/tasks/by-status", getStatusBreakdown);
router.get("/users/top-active", getMostActiveUsers);
router.get("/performance", getIndexReport);
router.get("/performance/index-report", getIndexReport);

module.exports = router;