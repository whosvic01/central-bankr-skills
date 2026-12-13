import { runDesk, main } from "../src/runner.js";
const question = process.argv.slice(2).filter((a) => a !== "--dry-run").join(" ") || "What is the market doing today?";
main(() => runDesk(question));
