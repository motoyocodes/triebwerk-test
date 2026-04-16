import { Router, type Request, type Response, type NextFunction } from "express";
import prisma from "../lib/prisma.js";
import { AppError } from "../lib/AppError.js";
import { assignPendingIssues } from "../components/assignIssuesLogic.js";
import { createIssueSchema, listIssuesSchema } from "../schemas/index.js";

const router = Router();


//POST /issues
// Report a new issue. Automatically assigned to a free agent if one exists.

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createIssueSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        errors: parsed.error.issues.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    const { description, userId } = parsed.data;

    // Verify the user exists before creating the issue
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, `User ${userId} not found`);
    }

    const newIssue = await prisma.issue.create({
      data: { description, userId },
    });

    // Automatically attempt assignment immediately
    await assignPendingIssues();

    // Fetch the updated issue to see if it has been assigned
    const updatedIssue = await prisma.issue.findUnique({
      where: { id: newIssue.id },
      include: { reportedBy: true, assignedAgent: true },
    });
    res.status(201).json(updatedIssue);
  } catch (error) {
    next(error);
  }
});

// POST /issues/:id/resolve
// Resolve an assigned issue. The agent becomes available and pending issues are re-queued.
router.post("/:id/resolve", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const issueId = parseInt(req.params.id as string);

    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: { assignedAgent: true },
    });

    if (!issue || !issue.agentId) {
      throw new AppError(404, `Issue ${issueId} not found or is not currently assigned`);
    }

    // Mark issue as resolved and make agent available again
    await prisma.$transaction([
      prisma.issue.update({
        where: { id: issueId },
        data: { status: "RESOLVED" },
      }),
      prisma.supportAgent.update({
        where: { id: issue.agentId },
        data: { isAvailable: true },
      }),
    ]);

    // System assigns unassigned issues automatically when an agent becomes available
    await assignPendingIssues();

    res.json({
      message: `Issue ${issueId} resolved. Agent ${issue.assignedAgent?.name} is now free.`,
    });
  } catch (error) {
    next(error);
  }
});

// GET /issues
// List issues with cursor-based pagination.
// Query params:
// limit  – number of issues to return (1–100, default 20)
// cursor – id of the last issue from the previous page (omit for first page)
// Response: { data: Issue[], nextCursor: number | null, limit: number }
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = listIssuesSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid query parameters",
        errors: parsed.error.issues.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
    }

    const { limit, cursor } = parsed.data;

    // Fetch one extra record to know if a next page exists without a COUNT query
    const issues = await prisma.issue.findMany({
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1, // skip the cursor row itself
      }),
      orderBy: { id: "asc" },
      include: { assignedAgent: true },
    });

    const hasNextPage = issues.length > limit;
    const data = hasNextPage ? issues.slice(0, limit) : issues;
    const nextCursor = hasNextPage ? data[data.length - 1].id : null;

    res.json({ data, nextCursor, limit });
  } catch (error) {
    next(error);
  }
});

// GET /issues/:id
// Fetch a single issue by id, including its assigned agent.
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const issueId = parseInt(req.params.id as string);
    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: { assignedAgent: true, reportedBy: true },
    });
    if (!issue) {
      throw new AppError(404, `Issue ${issueId} not found`);
    }
    res.json(issue);
  } catch (error) {
    next(error);
  }
});

export default router;
