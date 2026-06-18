require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const connectDB = require("../db");
const Task = require("../models/Task");

const TOTAL_RECORDS = 10000;
const OWNER_POOL_SIZE = 250;
const STATUS_VALUES = ["pending", "in-progress", "completed"];
const BATCH_SIZE = 1000;

function buildOwnerPool() {
  const owners = [];

  for (let i = 0; i < OWNER_POOL_SIZE; i += 1) {
    owners.push(new mongoose.Types.ObjectId());
  }

  return owners;
}

function buildSeedDocuments() {
  const owners = buildOwnerPool();
  const documents = [];

  for (let i = 0; i < TOTAL_RECORDS; i += 1) {
    const owner = owners[i % owners.length];
    const status = STATUS_VALUES[i % STATUS_VALUES.length];

    documents.push({
      title: `benchmark-task-${String(i + 1).padStart(5, "0")}`,
      owner: owner,
      description: `Synthetic benchmark task ${i + 1}`,
      status: status,
    });
  }

  return documents;
}

async function insertInBatches(documents) {
  for (let i = 0; i < documents.length; i += BATCH_SIZE) {
    const batch = documents.slice(i, i + BATCH_SIZE);
    await Task.collection.insertMany(batch, { ordered: false });
    process.stdout.write(`Inserted ${Math.min(i + BATCH_SIZE, documents.length)} of ${documents.length}\n`);
  }
}

async function main() {
  await connectDB();

  const documents = buildSeedDocuments();

  await Task.deleteMany({ title: { $regex: /^benchmark-task-/ } });
  await insertInBatches(documents);

  console.log(`Seed complete: ${documents.length} benchmark tasks inserted.`);
  process.exit(0);
}

main().catch(function (error) {
  console.error("Seed failed:", error.message);
  process.exit(1);
});