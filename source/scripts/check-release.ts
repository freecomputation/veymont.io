import { releaseConfigurationIssues } from "../lib/deployment/configuration.ts";

const args = process.argv.slice(2);
if (args.length !== 1) {
  console.error("Usage: pnpm release:check <closed-preview|staging-admissions|staging-billing|staging-membership>");
  process.exitCode = 1;
} else {
  const issues = releaseConfigurationIssues(args[0], process.env);
  if (issues.length) {
    console.error("Release configuration check failed:");
    for (const issue of issues) console.error(`- ${issue}`);
    process.exitCode = 1;
  } else {
    console.log("Release configuration shape passed. No resources were contacted or changed.");
    console.log("This does not certify provider connectivity, database grants, privacy approval, staging access protection, billing, or launch readiness. Complete docs/STAGING-ACCEPTANCE.md.");
  }
}
