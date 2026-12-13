import { fetchPaidResource, type PaidResult } from "./biq.js";
import { resourceById } from "./catalog.js";
import { SpendLedger } from "./ledger.js";
import { ResponseCache } from "./cache.js";
import { planSpend } from "./planner.js";

/** Shared session state across skills: one budget, one ledger, one cache. */
export const ledger = new SpendLedger(Number(process.env.BIQ_SESSION_BUDGET_USD ?? "0.25"));
export const cache = new ResponseCache<PaidResult>();

export function isDryRun(): boolean {
  return process.env.BIQ_DRY_RUN === "1" || process.argv.includes("--dry-run");
}

/** Run one paid resource through the full safety stack and print JSON. */
export async function runSkill(resourceId: string): Promise<PaidResult> {
  const resource = resourceById(resourceId);
  const dryRun = isDryRun();
  const result = await fetchPaidResource(resource, {
    dryRun,
    ledger,
    cache,
    privateKey: process.env.X402_PRIVATE_KEY,
  });
  console.log(JSON.stringify({
    skill: resourceId,
    dryRun,
    quotedUsd: result.quotedUsd,
    paidUsd: result.paidUsd,
    txHash: result.txHash,
    cacheHit: result.cacheHit,
    guard: result.guard ? { verdict: result.guard.verdict, detail: result.guard.detail } : null,
    framing: { suspicious: result.framing.suspicious, flags: result.framing.flags },
    data: result.data,
    ledger: ledger.summaryLine(),
  }, null, 2));
  if (dryRun) console.error("[dry-run] Payment requirements verified. Nothing signed, nothing paid.");
  return result;
}

/** Budget-desk skill: price the question, then buy only what earns its cents. */
export async function runDesk(question: string): Promise<void> {
  const plan = planSpend(question, { budgetUsd: ledger.remainingUsd });
  console.error(`[plan] ${plan.rationale}`);
  for (const s of plan.skip) console.error(`[skip] ${s.resource.id}: ${s.reason}`);
  for (const resource of plan.buy) await runSkill(resource.id);
  console.error(`[ledger] ${ledger.summaryLine()}`);
}

export function main(fn: () => Promise<unknown>): void {
  fn().catch((err: unknown) => {
    const e = err as Error & { code?: string };
    console.error(`error: [${e.code ?? "ERROR"}] ${e.message}`);
    process.exit(1);
  });
}
