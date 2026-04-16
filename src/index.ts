import express from "express";
import dotenv from "dotenv";
import issuesRouter from "./routes/issues.js";
import agentsRouter from "./routes/agents.js";
import usersRouter from "./routes/users.js";
import { errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Routes
app.use("/users", usersRouter);
app.use("/issues", issuesRouter);
app.use("/agents", agentsRouter);

//  error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[server]: Running at http://localhost:${PORT}`);
});
