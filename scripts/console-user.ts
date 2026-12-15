// Adds a console user. Usage: npm run console:user -- <email> <name> <role> <password>
// Roles: owner | admin | reviewer | developer | viewer. Run on the server (it uses DATABASE_URL from .env).
for (const f of [".env.local", ".env"]) { try { process.loadEnvFile(f); } catch { /* not there */ } }
import { loadConfig } from "@agency/shared";
import { openBrain } from "@agency/brain";
import { hashPassword, isRole } from "../apps/core/src/console-api.js";

const [email, name, role, password] = process.argv.slice(2);
if (!email || !name || !role || !password || !isRole(role) || password.length < 10) {
  console.error("Usage: npm run console:user -- <email> <name> <owner|admin|reviewer|developer|viewer> <password, 10+ chars>");
  process.exit(1);
}
const brain = await openBrain(loadConfig());
if (await brain.consoleUserByEmail(email)) { console.error("This email already has an account."); process.exit(1); }
const u = await brain.createConsoleUser({ email, name, role, pass_hash: await hashPassword(password) });
console.log(`created ${u.role} ${u.email} (${u.id})`);
await brain.db.close();
