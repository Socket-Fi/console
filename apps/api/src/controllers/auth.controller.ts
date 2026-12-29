import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";
import {
	sendOtp,
	verifyAccountOtp,
	resendOtp,
	completeOnboarding,
	serializeAccount,
} from "../services/account.service.js";
import {
	rotateRefreshToken,
	revokeRefreshToken,
} from "../services/token.service.js";
import { unauthorized } from "../utils/errors.js";

export const handleSendOtp = asyncHandler(async (req, res) => {
	const result = await sendOtp({
		email: req.body.email,
		ipAddress: req.ip,
		userAgent: req.get("user-agent"),
	});

	res.json({ success: true, data: result });
});

export const handleVerifyOtp = asyncHandler(async (req, res) => {
	const result = await verifyAccountOtp({
		email: req.body.email,
		otp: req.body.otp,
		ipAddress: req.ip,
		userAgent: req.get("user-agent"),
	});

	res.json({
		success: true,
		data: {
			account: serializeAccount(result.account),
			accessToken: result.accessToken,
			refreshToken: result.refreshToken,
		},
	});
});

export const handleResendOtp = asyncHandler(async (req, res) => {
	await resendOtp({ email: req.body.email });
	res.json({ success: true, data: null });
});

export const register = asyncHandler(async (req, res) => {
	const result = await completeOnboarding({
		accountId: req.user!.id,
		...req.body,
	});

	res.json({
		success: true,
		data: {
			account: serializeAccount(result.account),
		},
	});
});

export const me = asyncHandler(async (req, res) => {
	const account = await prisma.account.findUniqueOrThrow({
		where: { id: req.user!.id },
		include: { profile: true },
	});

	res.json({ success: true, data: { account: serializeAccount(account) } });
});

export const refresh = asyncHandler(async (req, res) => {
	const result = await rotateRefreshToken({
		refreshToken: req.body.refreshToken,
		ipAddress: req.ip,
		userAgent: req.get("user-agent"),
	});

	if (!result) throw unauthorized("Invalid refresh token");

	res.json({
		success: true,
		data: {
			accessToken: result.accessToken,
			refreshToken: result.refreshToken,
		},
	});
});

export const logout = asyncHandler(async (req, res) => {
	await revokeRefreshToken(req.body.refreshToken);
	res.status(204).send();
});
