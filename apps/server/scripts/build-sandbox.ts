/**
 * Builds the E2B image that machine learning and SQL problems run in. Run once per E2B account:
 *   npm run build:sandbox -w @interviewer/server
 */
import { defaultBuildLogger, Template } from "e2b";
import { HEAVY_TEMPLATE } from "../src/runner/e2b";

const template = Template()
  .fromPythonImage("3.12")
  .aptInstall(["postgresql"])
  .runCmd("pip install --no-cache-dir numpy torch --extra-index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir psycopg2-binary", { user: "root" })
  .runCmd("ln -sf /usr/lib/postgresql/*/bin/* /usr/local/bin/ && mkdir -p /home/user/pg && chown -R user:user /home/user", { user: "root" })
  .runCmd("initdb -D /home/user/pg -U user --auth=trust --encoding=UTF8 --locale=C")
  // Importing torch once here keeps it in memory: otherwise everyone's first run takes about 10 seconds.
  .setStartCmd("python3 -c 'import torch, numpy' && postgres -D /home/user/pg -k /tmp -c listen_addresses='' -c fsync=off", "pg_isready -h /tmp -U user");

await Template.build(template, HEAVY_TEMPLATE, { apiKey: process.env.E2B_API_KEY, cpuCount: 2, memoryMB: 2048, onBuildLogs: defaultBuildLogger() });
console.log("Built", HEAVY_TEMPLATE);
