import { z } from "zod";

export const sendOtpSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
  }),
});

export const verifyOtpSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    otp: z.string().length(6),
  }),
});

export const resendOtpSchema = sendOtpSchema;

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(1).max(120).optional(),
    companyName: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1),
  }),
});

export const logoutSchema = refreshSchema;
