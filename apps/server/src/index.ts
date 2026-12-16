import mongoose from "mongoose";
import { createApp } from "./app";
import { createFirebaseVerifier } from "./auth/firebase";
import { loadConfig } from "./config";

const config = loadConfig();

await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

const app = createApp({
  verifyToken: createFirebaseVerifier(config),
  isDatabaseReady: () => mongoose.connection.readyState === 1,
  webOrigin: config.WEB_ORIGIN,
});

const server = app.listen(config.PORT, () => {
  const signIn = config.FIREBASE_AUTH_EMULATOR_HOST ? "sign-in emulator" : "Firebase";
  console.log(`[server] listening on :${config.PORT} (${config.NODE_ENV}, ${signIn})`);
});

async function shutdown(signal: string) {
  console.log(`[server] ${signal} received, shutting down`);
  server.close();
  await mongoose.disconnect();
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
