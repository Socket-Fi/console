import ejs from "ejs";
import path from "node:path";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/errors.js";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
	if (transporter) return transporter;

	if (env.SMTP_HOST && ((env.SMTP_USER && env.SMTP_PASS) || env.LOCAL_SANDBOX || env.LOCAL_EMAIL_CAPTURE)) {
		transporter = nodemailer.createTransport({
			host: env.SMTP_HOST,
			port: env.SMTP_PORT ?? 587,
			secure: env.SMTP_PORT === 465,
			auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
			connectionTimeout: 10_000,
			greetingTimeout: 10_000,
			socketTimeout: 15_000,
		});
	}

	return transporter;
}

function formatExpiry(expiresIn: string): string {
	const match = expiresIn.match(/^(\d+)([smhd])$/);
	if (!match) return "5 minutes";
	const amount = Number(match[1]);
	const unit = match[2]!;
	const labels: Record<string, string> = {
		s: "second",
		m: "minute",
		h: "hour",
		d: "day",
	};
	const label = labels[unit] ?? "minute";
	return `${amount} ${label}${amount === 1 ? "" : "s"}`;
}

export async function sendOtpEmail(email: string, otp: string): Promise<void> {
	const t = getTransporter();

	const expiryDisplay = formatExpiry(env.OTP_EXPIRES_IN);

	const html = await ejs.renderFile(
		path.resolve("src", "views", "otp-email.ejs"),
		{ otp, expiry: expiryDisplay },
	);
	const text = `Your verification code is: ${otp}\n\nThis code expires in ${expiryDisplay}.`;

	if (t && env.SMTP_FROM) {
		try {
			await t.sendMail({
				from: env.SMTP_FROM,
				to: email,
				subject: "Your SocketFi verification code",
				text,
				html,
			});
			console.log("[EMAIL] Verification message accepted by mail server");
			return;
		} catch {
			throw new ApiError(503, "email_unavailable", "We could not send your code. Please try again shortly.");
		}
	}
  throw new ApiError(503, "email_unavailable", "Email delivery is not configured.");
}
