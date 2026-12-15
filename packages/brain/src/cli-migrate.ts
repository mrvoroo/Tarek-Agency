import { loadConfig } from "@agency/shared";
import { openBrain } from "./index.js";

const brain = await openBrain(loadConfig());
console.log(`migrations up to date (${brain.db.kind})`);
await brain.db.close();
