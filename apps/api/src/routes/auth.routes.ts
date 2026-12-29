import { Router } from "express";
import {
  handleSendOtp,
  handleVerifyOtp,
  handleResendOtp,
  register,
  me,
  refresh,
  logout,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  sendOtpSchema,
  verifyOtpSchema,
  resendOtpSchema,
  registerSchema,
  refreshSchema,
  logoutSchema,
} from "../validators/auth.schemas.js";

export const authRouter = Router();

authRouter.post("/send-otp", validate(sendOtpSchema), handleSendOtp);
authRouter.post("/verify-otp", validate(verifyOtpSchema), handleVerifyOtp);
authRouter.post("/otp/resend", validate(resendOtpSchema), handleResendOtp);
authRouter.post("/register", requireAuth, validate(registerSchema), register);
authRouter.get("/me", requireAuth, me);
authRouter.post("/refresh", validate(refreshSchema), refresh);
authRouter.post("/logout", validate(logoutSchema), logout);
