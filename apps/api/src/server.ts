import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { createApp } from "./app.js";

const app = createApp();

const server = app.listen(env.PORT, env.HOST, () => {
  console.log(`SocketFi dev portal backend running on http://localhost:${env.PORT}`);
});

const internalServer = env.INTERNAL_TLS_PORT ? createServer({
  cert: readFileSync(env.INTERNAL_TLS_CERT!), key: readFileSync(env.INTERNAL_TLS_KEY!),
}, app).listen(env.INTERNAL_TLS_PORT, "127.0.0.1") : undefined;

async function shutdown(signal: string) {
  internalServer?.close();
  console.log(`${signal} received. Shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
