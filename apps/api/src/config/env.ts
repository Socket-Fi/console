import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	PORT: z.coerce.number().int().positive().default(6060),
  HOST: z.string().default("0.0.0.0"),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  CONSOLE_NETWORKS: z.enum(["TESTNET", "PUBLIC", "BOTH"]).default("BOTH"),
  PAYMASTER_PROVISIONING_ENABLED: z.enum(["true", "false"]).default("true").transform(value => value === "true"),
  LOCAL_EMAIL_CAPTURE: z.enum(["true", "false"]).default("false").transform(value => value === "true"),
  INTERNAL_TLS_CERT: z.string().optional(),
  INTERNAL_TLS_KEY: z.string().optional(),
  INTERNAL_TLS_PORT: z.coerce.number().int().positive().optional(),
  LOCAL_SANDBOX: z.enum(["true", "false"]).default("false").transform(value => value === "true"),
  SOCKETFI_PAYMASTER_API_URL: z.string().url().default("https://api.socket.fi"),
  SOCKETFI_TENANT_API_URL: z.string().url().default("https://api.socket.fi"),
	DATABASE_URL: z.string().min(1),
	JWT_ACCESS_SECRET: z.string().min(32),
	JWT_REFRESH_SECRET: z.string().min(32),
	JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
	JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),
	CORS_ORIGIN: z
		.string()
		.default(
			"http://localhost:5173,http://localhost:3000,https://console.socket.fi,https://www.console.socket.fi",
		),
	OTP_EXPIRES_IN: z.string().default("5m"),
	SMTP_HOST: z.string().optional(),
	SMTP_PORT: z.coerce.number().int().positive().optional(),
	SMTP_USER: z.string().optional(),
	SMTP_PASS: z.string().optional(),
	SMTP_FROM: z.string().email().optional(),
  SOCKETFI_PROJECT_CONTROL_PLANE_KEY: z.string().min(32).optional(),
  SOCKETFI_CONSOLE_ADMIN_API_KEY: z.string().min(32).optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
	console.error(
		"Invalid environment variables",
		parsed.error.flatten().fieldErrors,
	);
	process.exit(1);
}

export const env = parsed.data;
if (env.LOCAL_SANDBOX && (env.NODE_ENV !== "development" || env.HOST !== "127.0.0.1" ||
    new URL(env.DATABASE_URL).hostname !== "127.0.0.1" || !new URL(env.DATABASE_URL).pathname.startsWith("/socketfi_console_local") ||
    env.SMTP_HOST !== "127.0.0.1")) {
  throw new Error("Local sandbox requires development mode, a loopback host/database and local email capture.");
}
if (env.LOCAL_EMAIL_CAPTURE && (env.NODE_ENV === "production" || env.HOST !== "127.0.0.1" || env.SMTP_HOST !== "127.0.0.1")) {
  throw new Error("Local email capture requires a loopback development server.");
}
if ([env.INTERNAL_TLS_CERT, env.INTERNAL_TLS_KEY, env.INTERNAL_TLS_PORT].filter(Boolean).length % 3 !== 0) {
  throw new Error("Configure all internal TLS settings together.");
}
export const enabledNetworks = env.CONSOLE_NETWORKS === "BOTH" ? ["TESTNET", "PUBLIC"] : [env.CONSOLE_NETWORKS];
export const corsOrigins = env.CORS_ORIGIN.split(",").map((origin) =>
	origin.trim(),
);
