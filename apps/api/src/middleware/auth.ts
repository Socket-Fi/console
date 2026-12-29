import { prisma } from "../config/prisma.js";
import { unauthorized } from "../utils/errors.js";
import { verifyAccessToken } from "../services/token.service.js";
import { asyncHandler } from "../utils/async-handler.js";

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw unauthorized();

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw unauthorized("Invalid or expired token");
  }

  const account = await prisma.account.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, status: true },
  });

  if (!account || account.status !== "ACTIVE") throw unauthorized();
  req.user = account;
  next();
});
