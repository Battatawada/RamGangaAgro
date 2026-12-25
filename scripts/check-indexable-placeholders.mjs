/**
 * Fails the build when a page marked search-indexable still contains {{PLACEHOLDERS}}.
 */
import { readFile } from "node:fs/promises";

const PLACEHOLDER = /\{\{[A-Z0-9_]+\}\}/;

const paths = ["/", "/our-farm", "/our-farm/story", "/our-farm/the-land", "/our-farm/practices",
  "/grow", "/contact", "/follow", "/privacy", "/terms", "/book", "/wholesale", "/journal"];
const sources = paths.flatMap(path => ["","/hi"].map(prefix => {
  const route = prefix + (path === "/" ? "" : path);
  return {path:route || "/", files:["src/app"+route+"/page.tsx"]};
}));
sources.push({path:"Shared content", files:["src/content/seo.ts","src/content/story.ts",
  "src/app/hi/shared.tsx","src/content/crops.ts","src/components/BookingDesk.tsx"]});

async function main() {
  const failures = [];

  for (const { path, files } of sources) {
    for (const file of files) {
      const text = await readFile(file, "utf8");
      if (PLACEHOLDER.test(text)) {
        failures.push(`${path}: placeholder remains in ${file}`);
      }
    }
  }

  if (failures.length > 0) {
    console.error("Indexable pages still contain placeholders:");
    for (const line of failures) console.error(`  ${line}`);
    process.exit(1);
  }

  console.log("Indexable placeholder check passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
