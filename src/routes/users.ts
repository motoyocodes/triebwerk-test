import { Router, type Request, type Response, type NextFunction } from "express";
import prisma from "../lib/prisma.js";
import { AppError } from "../lib/AppError.js";
import { createUserSchema } from "../schemas/index.js";

const router = Router();

// POST /users
// Create a new user.
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        errors: parsed.error.issues.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    const { name, email } = parsed.data;

    // email has a unique constraint 
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, `A user with email "${email}" already exists`);
    }

    const user = await prisma.user.create({ data: { name, email } });
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
});

// GET /users
// List all users.
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { id: "asc" } });
    res.json(users);
  } catch (error) {
    next(error);
  }
});

// GET /users/:id
// Fetch a single user including all their reported issues.
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = parseInt(req.params.id as string);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        issues: {
          include: { assignedAgent: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!user) {
      throw new AppError(404, `User ${userId} not found`);
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
});

export default router;
