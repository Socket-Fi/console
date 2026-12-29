import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";

export function validate(schema: ZodSchema): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.parse({ body: req.body, params: req.params, query: req.query }) as {
      body: Record<string, unknown>;
    };
    req.body = parsed.body;
    next();
  };
}
