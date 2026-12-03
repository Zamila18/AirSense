// `npm test`: runs the Vitest unit tests for the rules engine in src/lib.
// On Windows, Vitest loads two copies of itself when the terminal's folder has a lowercase drive
// letter (f:\ instead of F:\, as VS Code's terminal sometimes opens it), and every test file then
// fails with "Cannot read properties of undefined (reading 'config')". So this starts it from the
// same folder spelled with an uppercase drive letter. Extra arguments go to Vitest.
import { spawnSync } from "node:child_process";

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(run.status ?? 1);
