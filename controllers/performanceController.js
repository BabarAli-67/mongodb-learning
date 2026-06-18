const {
  getIndexPerformanceReports,
  getQueryPatternReport,
} = require("../services/performanceService");

function sendPerformanceError(res, fallbackMessage, error) {
  return res.status(500).json({
    success: false,
    message: fallbackMessage,
    error: error.message,
  });
}

async function getIndexReport(req, res) {
  try {
    const reports = await getIndexPerformanceReports();

    if (reports.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No task data available for performance analysis",
        reports: [],
      });
    }

    return res.status(200).json({
      success: true,
      generatedAt: new Date().toISOString(),
      queryPatterns: getQueryPatternReport(),
      reports: reports,
    });
  } catch (error) {
    return sendPerformanceError(res, "Failed to generate index performance report", error);
  }
}

module.exports = {
  getIndexReport: getIndexReport,
};