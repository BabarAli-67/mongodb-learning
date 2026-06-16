require("dotenv").config({ quiet: true });

const express = require("express");
const connectDB = require("./db");
require("./models/User");
const taskRoutes = require("./routes/taskRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", function (req, res) {
  res.send("Server is running and MongoDB is connected");
});

app.use("/api/tasks", taskRoutes);

async function startServer() {
  await connectDB();

  app.listen(PORT, function () {
    console.log("Express server started on port " + PORT);
  });
}

startServer();
