import { z } from "zod";

// Schema for POST /users
export const createUserSchema = z.object({
  name: z
    .string({ message: "name is required" })
    .trim()
    .min(1, "name cannot be empty")
    .max(100, "name must be at most 100 characters"),
  email: z
    .string({ message: "email is required" })
    .trim()
    .email("email must be a valid email address"),
});

// Schema for POST /issues
// description must be a non-empty string; userId must reference an existing user.
export const createIssueSchema = z.object({
  description: z
    .string({ message: "description is required" })
    .trim()
    .min(1, "description cannot be empty")
    .max(1000, "description must be at most 1000 characters"),
  userId: z
    .number({ message: "userId is required and must be a number" })
    .int("userId must be an integer")
    .positive("userId must be a positive integer"),
});

// Schema for POST /agents
// name must be a non-empty string.
export const createAgentSchema = z.object({
  name: z
    .string({ message: "name is required" })
    .trim()
    .min(1, "name cannot be empty")
    .max(100, "name must be at most 100 characters"),
});

// Schema for GET /issues query parameters.
// limit  – how many records to return (1–100, default 20)
// cursor – the id of the last issue from the previous page (omit for first page)
export const listIssuesSchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 20))
    .pipe(z.number().int().min(1, "limit must be ≥ 1").max(100, "limit must be ≤ 100")),
  cursor: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined))
    .pipe(z.number().int().positive().optional()),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type CreateIssueInput = z.infer<typeof createIssueSchema>;
export type CreateAgentInput = z.infer<typeof createAgentSchema>;
export type ListIssuesInput = z.infer<typeof listIssuesSchema>;
