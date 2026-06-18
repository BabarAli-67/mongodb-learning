const Task = require("../models/Task");

function collectPlanStages(plan, stages) {
  const collectedStages = stages || [];

  if (!plan || typeof plan !== "object") {
    return collectedStages;
  }

  if (typeof plan.stage === "string") {
    collectedStages.push(plan.stage);
  }

  if (plan.inputStage) {
    collectPlanStages(plan.inputStage, collectedStages);
  }

  if (Array.isArray(plan.inputStages)) {
    plan.inputStages.forEach(function (stage) {
      collectPlanStages(stage, collectedStages);
    });
  }

  if (plan.shards && typeof plan.shards === "object") {
    Object.values(plan.shards).forEach(function (shardPlan) {
      collectPlanStages(shardPlan, collectedStages);
    });
  }

  return collectedStages;
}

function extractCursorExplain(explain) {
  if (!explain || typeof explain !== "object") {
    return null;
  }

  if (explain.queryPlanner && explain.executionStats) {
    return explain;
  }

  if (Array.isArray(explain.stages)) {
    for (let i = 0; i < explain.stages.length; i += 1) {
      const stage = explain.stages[i];

      if (stage.$cursor && stage.$cursor.queryPlanner) {
        return stage.$cursor;
      }
    }
  }

  return null;
}

function normalizeExplain(explain) {
  const cursorExplain = extractCursorExplain(explain);

  if (!cursorExplain) {
    return {
      winningPlan: "UNKNOWN",
      executionTimeMillis: 0,
      totalDocsExamined: 0,
      totalKeysExamined: 0,
      indexUsed: false,
      scanType: "UNKNOWN",
      planStages: [],
    };
  }

  const winningPlan = cursorExplain.queryPlanner.winningPlan || {};
  const planStages = collectPlanStages(winningPlan, []);
  const hasIndexScan = planStages.includes("IXSCAN");
  const hasCollectionScan = planStages.includes("COLLSCAN");

  return {
    winningPlan: planStages[0] || winningPlan.stage || "UNKNOWN",
    executionTimeMillis:
      (cursorExplain.executionStats && cursorExplain.executionStats.executionTimeMillis) ||
      (explain.executionStats && explain.executionStats.executionTimeMillis) ||
      0,
    totalDocsExamined:
      (cursorExplain.executionStats && cursorExplain.executionStats.totalDocsExamined) ||
      (explain.executionStats && explain.executionStats.totalDocsExamined) ||
      0,
    totalKeysExamined:
      (cursorExplain.executionStats && cursorExplain.executionStats.totalKeysExamined) ||
      (explain.executionStats && explain.executionStats.totalKeysExamined) ||
      0,
    indexUsed: hasIndexScan,
    scanType: hasIndexScan ? "IXSCAN" : hasCollectionScan ? "COLLSCAN" : "UNKNOWN",
    planStages: planStages,
  };
}

async function explainFindReport(query, queryLabel) {
  const explain = await query.explain("executionStats");
  const normalized = normalizeExplain(explain);

  return {
    query: queryLabel,
    winningPlan: normalized.winningPlan,
    executionTimeMillis: normalized.executionTimeMillis,
    totalDocsExamined: normalized.totalDocsExamined,
    totalKeysExamined: normalized.totalKeysExamined,
    indexUsed: normalized.indexUsed,
    scanType: normalized.scanType,
    planStages: normalized.planStages,
  };
}

async function explainAggregateReport(pipeline, queryLabel) {
  const explain = await Task.aggregate(pipeline).explain("executionStats");
  const normalized = normalizeExplain(explain);

  return {
    query: queryLabel,
    winningPlan: normalized.winningPlan,
    executionTimeMillis: normalized.executionTimeMillis,
    totalDocsExamined: normalized.totalDocsExamined,
    totalKeysExamined: normalized.totalKeysExamined,
    indexUsed: normalized.indexUsed,
    scanType: normalized.scanType,
    planStages: normalized.planStages,
  };
}

function getQueryPatternReport() {
  return [
    {
      queryPattern: "Task.create({ owner, title })",
      usedBy: "controllers/taskController.js#createTask",
      recommendedIndex: "{ owner: 1, title: 1 } unique",
      reason: "Prevents duplicate owner/title pairs and accelerates owner-scoped title lookups.",
    },
    {
      queryPattern: "Task.find().populate({ path: 'owner' })",
      usedBy: "controllers/taskController.js#getAllTasks",
      recommendedIndex: "No additional filter index",
      reason: "Full collection read with population; there is no predicate to accelerate.",
    },
    {
      queryPattern: "Task.findById(id)",
      usedBy: "controllers/taskController.js#getSingleTask, updateTask, deleteTask",
      recommendedIndex: "Default _id index",
      reason: "MongoDB already indexes _id automatically.",
    },
    {
      queryPattern: "Task.aggregate([{ $match: { owner } }, ...])",
      usedBy: "services/analyticsService.js#getUserTaskStats",
      recommendedIndex: "{ owner: 1, createdAt: -1 }",
      reason: "Supports owner filtering and owner-scoped time ordering when analytics are extended.",
    },
    {
      queryPattern: "Task.aggregate([{ $group: { _id: '$status' } }])",
      usedBy: "services/analyticsService.js#getTasksGroupedByStatus",
      recommendedIndex: "{ status: 1 }",
      reason: "Helps status-filtered workloads and keeps status cardinality indexed for selective queries.",
    },
    {
      queryPattern: "Task.aggregate([{ $group: { _id: '$owner' } }])",
      usedBy: "services/analyticsService.js#getTopActiveUsers",
      recommendedIndex: "{ owner: 1 }",
      reason: "Owner is the grouping key, so the existing owner prefix on the compound index can support owner-centric access patterns.",
    },
  ];
}

async function getIndexPerformanceReports() {
  const sampleTask = await Task.findOne({}).sort({ createdAt: 1 }).lean();

  if (!sampleTask) {
    return [];
  }

  const ownerId = sampleTask.owner;
  const title = sampleTask.title;
  const status = sampleTask.status;

  const reports = [];

  reports.push(
    await explainFindReport(
      Task.findOne({ owner: ownerId, title: title }).hint({ $natural: 1 }),
      "Task.findOne({ owner, title }) forced COLLSCAN baseline"
    )
  );

  reports.push(
    await explainFindReport(
      Task.findOne({ owner: ownerId, title: title }),
      "Task.findOne({ owner, title }) optimized lookup"
    )
  );

  reports.push(
    await explainFindReport(
      Task.find({ owner: ownerId }).sort({ createdAt: -1 }).limit(10),
      "Task.find({ owner }).sort({ createdAt: -1 })"
    )
  );

  reports.push(
    await explainFindReport(
      Task.find({ status: status }).sort({ createdAt: -1 }).limit(10),
      "Task.find({ status }).sort({ createdAt: -1 })"
    )
  );

  reports.push(
    await explainAggregateReport(
      [
        {
          $match: {
            owner: ownerId,
          },
        },
        {
          $group: {
            _id: "$owner",
            totalTasks: { $sum: 1 },
            completedTasks: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
          },
        },
      ],
      "Task.aggregate([{ $match: { owner } }, { $group: ... }])"
    )
  );

  return reports;
}

module.exports = {
  getIndexPerformanceReports: getIndexPerformanceReports,
  getQueryPatternReport: getQueryPatternReport,
  normalizeExplain: normalizeExplain,
  explainFindReport: explainFindReport,
  explainAggregateReport: explainAggregateReport,
};