// Pre-commit secret scan of staged changes. CI scans every push as well.
import { spawnSync } from "node:child_process";

const result = spawnSync(
  "gitleaks",
  ["git", "--pre-commit", "--staged", "--redact", "--no-banner"],
  {
    stdio: "inherit",
  },
);

if (result.error && "code" in result.error && result.error.code === "ENOENT") {
  console.error(
    "gitleaks is not installed: the commit is blocked. Install it (see CONTRIBUTING.md, 'Set up').",
  );
  process.exit(1);
}
process.exit(result.status ?? 1);
