const yargs = require("yargs/yargs");
const { hideBin } = require("yargs/helpers");
const storage = require("./storage");

yargs(hideBin(process.argv))
  .command(
    "add <title>",
    "Add a new task",
    function (yargs) {
      return yargs.positional("title", {
        describe: "The task title",
        type: "string",
      });
    },
    function (argv) {
      const tasks = storage.loadTasks();

      if (argv.title === "") {
        console.log("Task title cannot be empty");
        return;
      }

      for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].title === argv.title) {
          console.log("Task already exists");
          return;
        }
      }

      let nextId = 1;
      if (tasks.length > 0) {
        nextId = tasks[tasks.length - 1].id + 1;
      }

      const newTask = {
        id: nextId,
        title: argv.title,
        status: "pending",
      };

      tasks.push(newTask);
      storage.saveTasks(tasks);

      console.log("Task added successfully!");
      console.log("Title:", newTask.title);
      console.log("Status:", newTask.status);
    }
  )
  .command(
    "list",
    "List all tasks",
    function () {},
    function () {
      const tasks = storage.loadTasks();

      if (tasks.length === 0) {
        console.log("No tasks found.");
        return;
      }

      for (let i = 0; i < tasks.length; i++) {
        console.log(
          tasks[i].id + " | " + tasks[i].title + " | " + tasks[i].status
        );
      }
    }
  )
  .command(
    "remove <id>",
    "Remove a task by id",
    function (yargs) {
      return yargs.positional("id", {
        describe: "The task id to remove",
        type: "number",
      });
    },
    function (argv) {
      const tasks = storage.loadTasks();

      let found = null;
      for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id === argv.id) {
          found = tasks[i];
          break;
        }
      }

      if (found === null) {
        console.log("No task found with id:", argv.id);
        return;
      }

      const newTasks = [];
      for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id !== argv.id) {
          newTasks.push(tasks[i]);
        }
      }

      storage.saveTasks(newTasks);

      console.log("Task removed successfully!");
      console.log("Removed id:", found.id);
      console.log("Removed title:", found.title);
    }
  )
  .demandCommand(1, "Please use a command: add, list, or remove")
  .help()
  .parse();
