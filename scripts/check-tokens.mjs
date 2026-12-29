// Fails when packages/design-tokens/theme.css no longer matches src/tokens.ts.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const packageRoot = new URL("../packages/design-tokens/", import.meta.url);
const temp = mkdtempSync(join(tmpdir(), "pmi-tokens-"));
const freshTheme = join(temp, "theme.css");

function read(file) {
  return readFileSync(file, "utf8").replaceAll("\r\n", "\n");
}

try {
  execFileSync(process.execPath, ["scripts/generate-theme.ts", freshTheme], {
    cwd: packageRoot,
    stdio: "inherit",
  });
  if (read(new URL("theme.css", packageRoot)) !== read(freshTheme)) {
    console.error('Tokens drift: run "pnpm tokens" and commit the result');
    process.exitCode = 1;
  } else {
    console.log("tokens: up to date");
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
