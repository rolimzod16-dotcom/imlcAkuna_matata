/**
 * @deprecated Use scripts/restore-original-logo.js instead.
 * This entry point delegates to the original-logo restore workflow.
 */
require("child_process").execFileSync(process.execPath, [require("path").join(__dirname, "restore-original-logo.js")], {
  stdio: "inherit"
});