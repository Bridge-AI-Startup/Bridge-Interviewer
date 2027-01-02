/**
 * Builds the two E2B images: one that machine learning and SQL problems run in, and one with a
 * JDK and g++ for Java and C++. Run once per E2B account:
 *   npm run build:sandbox -w @interviewer/server
 *   npm run build:sandbox -w @interviewer/server -- compiled    only the Java and C++ one
 */
import { defaultBuildLogger, Template } from "e2b";
import { COMPILED_TEMPLATE, HEAVY_TEMPLATE } from "../src/runner/e2b";

const template = Template()
  .fromPythonImage("3.12")
  .aptInstall(["postgresql"])
  .runCmd("pip install --no-cache-dir numpy torch --extra-index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir psycopg2-binary", { user: "root" })
  .runCmd("ln -sf /usr/lib/postgresql/*/bin/* /usr/local/bin/ && mkdir -p /home/user/pg && chown -R user:user /home/user", { user: "root" })
  .runCmd("initdb -D /home/user/pg -U user --auth=trust --encoding=UTF8 --locale=C")
  // Importing torch once here keeps it in memory: otherwise everyone's first run takes about 10 seconds.
  .setStartCmd("python3 -c 'import torch, numpy' && postgres -D /home/user/pg -k /tmp -c listen_addresses='' -c fsync=off", "pg_isready -h /tmp -U user");

// python3 reports a failed compile.
const compiled = Template().fromPythonImage("3.12").aptInstall(["default-jdk-headless", "g++"]);

const only = process.argv[2];
if (only !== "heavy") {
  await Template.build(compiled, COMPILED_TEMPLATE, { apiKey: process.env.E2B_API_KEY, cpuCount: 2, memoryMB: 2048, onBuildLogs: defaultBuildLogger() });
  console.log("Built", COMPILED_TEMPLATE);
}
if (only === "compiled") process.exit(0);

await Template.build(template, HEAVY_TEMPLATE, { apiKey: process.env.E2B_API_KEY, cpuCount: 2, memoryMB: 2048, onBuildLogs: defaultBuildLogger() });
console.log("Built", HEAVY_TEMPLATE);
