import { Router, type Request, type Response, type NextFunction } from "express";
import prisma from "../lib/prisma.js";
import { AppError } from "../lib/AppError.js";
import { createAgentSchema } from "../schemas/index.js";

const router = Router();

// POST /agents
// Create a new support agent.
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createAgentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        errors: parsed.error.issues.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    const { name } = parsed.data;
    const agent = await prisma.supportAgent.create({ data: { name } });
    res.status(201).json(agent);
  } catch (error) {
    next(error);
  }
});

// GET /agents
// List all agents with their current availability status.
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const agents = await prisma.supportAgent.findMany({
      orderBy: { id: "asc" },
    });
    res.json(agents);
  } catch (error) {
    next(error);
  }
});

// GET /agents/:id
// Fetch a single agent by id, including their assigned issues.
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const agentId = parseInt(req.params.id as string);
    const agent = await prisma.supportAgent.findUnique({
      where: { id: agentId },
      include: { issues: true },
    });
    if (!agent) {
      throw new AppError(404, `Agent ${agentId} not found`);
    }
    res.json(agent);
  } catch (error) {
    next(error);
  }
});

export default router;
