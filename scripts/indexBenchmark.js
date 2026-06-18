require("dotenv").config({ quiet: true });

const connectDB = require("../db");
const { getIndexPerformanceReports } = require("../services/performanceService");

function printReport(report) {
  console.log(`Query: ${report.query}`);
  console.log(`Winning Plan: ${report.winningPlan}`);
  console.log(`Scan Type: ${report.scanType}`);
  console.log(`Docs Examined: ${report.totalDocsExamined}`);
  console.log(`Keys Examined: ${report.totalKeysExamined}`);
  console.log(`Execution Time: ${report.executionTimeMillis} ms`);
  console.log(`Index Used: ${report.indexUsed}`);
  console.log("");
}

async function main() {
  await connectDB();

  const reports = await getIndexPerformanceReports();

  if (reports.length === 0) {
    console.log("No task data found. Run the seedPerformanceData script first.");
    process.exit(0);
  }

  reports.forEach(printReport);
  process.exit(0);
}

main().catch(function (error) {
  console.error("Benchmark failed:", error.message);
  process.exit(1);
});