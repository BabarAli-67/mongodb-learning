const fs = require("fs");

const file = "tasks.json";

function loadTasks() {
  if (!fs.existsSync(file)) {
    return [];
  }

  const data = fs.readFileSync(file, "utf8");
  const tasks = JSON.parse(data);
  return tasks;
}

function saveTasks(tasks) {
  const data = JSON.stringify(tasks, null, 2);
  fs.writeFileSync(file, data, "utf8");
}

module.exports = {
  loadTasks: loadTasks,
  saveTasks: saveTasks,
};
