import { type Request, type Response, type NextFunction } from "express";
import { AppError } from "../lib/AppError.js";

// Express error-handling middleware.

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    console.error(`[AppError] ${err.statusCode} – ${err.message}`);
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Unexpected error handling
  console.error("[UnhandledError]", err);

  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";

  res.status(500).json({ error: message });
};
