import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { ApiError } from "../utils/errors.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: {
        code: "validation_error",
        message: "Validation failed",
        details: error.flatten().fieldErrors,
      },
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return res.status(400).json({
      success: false,
      error: {
        code: "database_error",
        message: "Database request failed",
        details: { prismaCode: error.code },
      },
    });
  }

  if (error?.type === "entity.parse.failed" || error?.type === "entity.too.large") {
    return res.status(error.type === "entity.too.large" ? 413 : 400).json({
      success: false, error: { code: "invalid_request", message: error.type === "entity.too.large" ? "The request is too large." : "Enter a valid request." },
    });
  }
  // Error objects may contain request payloads, database values or credentials.
  console.error("Unhandled console request error", { type: error instanceof Error ? error.name : "UnknownError" });

  return res.status(500).json({
    success: false,
    error: {
      code: "internal_server_error",
      message: "Something went wrong",
    },
  });
};
