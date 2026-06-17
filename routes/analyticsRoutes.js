const express = require("express");
const {
  getGlobalStats,
  getUserStats,
  getStatusBreakdown,
  getMostActiveUsers,
} = require("../controllers/analyticsController");

const router = express.Router();

router.get("/global/task-stats", getGlobalStats);
router.get("/users/:userId/task-stats", getUserStats);
router.get("/tasks/by-status", getStatusBreakdown);
router.get("/users/top-active", getMostActiveUsers);

module.exports = router;