import { createHmac } from "node:crypto";
import type { Pool } from "pg";
import { describe, expect, it, vi } from "vitest";
import { createLiveWebhookHandler, liveWebhookBodyLimit } from "../src/server/live-webhook-adapter.js";
import { assertHostedLiveDatabase, createHostedLiveWebhookHandler, matchesHostedLivePilot, readHostedLiveConfig } from "../src/server/hosted-live-webhook.js";
import { LivePilotTransferLedger } from "../src/storage/postgres/live-pilot-transfer.js";

const approval = "afc27cd6-2b3e-4c41-b1e7-9220e268cf02";
const secret = "whsec_fixture_connected";
const event = { object: "event", id: "evt_demo", livemode: true, type: "payout.paid", account: "acct_recipient", data: { object: { object: "payout", id: "po_demo", livemode: true } } };
const raw = Buffer.from(JSON.stringify(event, null, 2));
function sign(body: Buffer, key = secret, now = Math.floor(Date.now()/1000)) {
  return `t=${now},v1=${createHmac("sha256",key).update(`${now}.`).update(body).digest("hex")}`;
}
function request(body = raw, sig = sign(body)) {
  return new Request("https://example.invalid/api/stripe-live-connected", { method: "POST", headers: { "stripe-signature": sig }, body: new Uint8Array(body) });
}
function config(): NodeJS.ProcessEnv {
  return { OPENPAYABLES_HOSTED_LIVE_CONFIRM: "YES_HOSTED_LIVE_OBSERVATIONS_ONLY",
    OPENPAYABLES_HOSTED_LIVE_DATABASE_URL: "postgresql://openpayables_live_webhook:fixture@db.example.invalid/openpayables_live",
    OPENPAYABLES_HOSTED_LIVE_STRIPE_READ_KEY: "rk_live_fixture", OPENPAYABLES_HOSTED_LIVE_PLATFORM_ACCOUNT_ID: "acct_payer",
    OPENPAYABLES_HOSTED_LIVE_RECIPIENT_ACCOUNT_ID: "acct_recipient", OPENPAYABLES_HOSTED_LIVE_APPROVAL_ID: approval,
    OPENPAYABLES_HOSTED_LIVE_PLATFORM_WEBHOOK_SECRET: "whsec_fixture_platform", OPENPAYABLES_HOSTED_LIVE_CONNECTED_WEBHOOK_SECRET: secret };
}
const validRole = { db: "openpayables_live", actor: "openpayables_live_webhook", active_actor: "openpayables_live_webhook", elevated: false, memberships: false, database_create: false, schema_create: false, unexpected_writes: 0, required_grants: true };

describe("Hosted LIVE observer", () => {
  it("authenticates exact bytes, rejects TEST, wrong scope, tampering, stale signature and oversized requests", async () => {
    const reconcile = vi.fn().mockResolvedValue(true);
    const handle = createLiveWebhookHandler({ scope: "connected", secret, reconcile });
    expect((await handle(request())).status).toBe(200);
    expect(reconcile).toHaveBeenCalledWith({ id: "evt_demo", kind: "payout", accountId: "acct_recipient", payoutId: "po_demo" });
    const test = Buffer.from(JSON.stringify({ ...event, livemode: false }));
    for (const req of [request(test),request(Buffer.from(JSON.stringify(event)), sign(raw)),request(raw,sign(raw,"whsec_wrong")),request(raw,sign(raw,secret,1))]) expect((await handle(req)).status).toBe(400);
    expect((await createLiveWebhookHandler({ scope: "platform", secret, reconcile })(request())).status).toBe(400);
    expect((await handle(request(Buffer.alloc(liveWebhookBodyLimit+1)))).status).toBe(413);
    expect((await handle(new Request("https://example.invalid"))).status).toBe(405);
    expect(reconcile).toHaveBeenCalledTimes(1);
  });
  it("retries processing errors without leaking private data", async () => {
    const handle = createLiveWebhookHandler({ scope: "connected", secret, reconcile: vi.fn().mockRejectedValue(new Error("private credential")) });
    const response = await handle(request());
    expect(response.status).toBe(503); expect(await response.text()).toBe("Retry later");
  });
  it("requires isolated LIVE settings and both secrets, without requiring a transfer or payout ID", () => {
    expect(readHostedLiveConfig("connected",config())).toMatchObject({ approval, payer: "acct_payer", recipient: "acct_recipient", secret });
    for (const overrides of [{ OPENPAYABLES_HOSTED_LIVE_CONFIRM: "NO" }, { OPENPAYABLES_HOSTED_SANDBOX_CONFIRM: "YES_HOSTED_SANDBOX_ONLY" },
      { OPENPAYABLES_HOSTED_LIVE_STRIPE_READ_KEY: "rk_test_fixture" }, { OPENPAYABLES_HOSTED_LIVE_STRIPE_READ_KEY: "sk_live_fixture" },
      { OPENPAYABLES_HOSTED_LIVE_DATABASE_URL: "postgresql://openpayables_live_webhook:fixture@db.example.invalid/openpayables_test" },
      { OPENPAYABLES_HOSTED_LIVE_DATABASE_URL: "postgresql://openpayables_live_operator:fixture@db.example.invalid/openpayables_live" },
      { OPENPAYABLES_HOSTED_LIVE_DATABASE_URL: "postgresql://openpayables_live_webhook:fixture@db.example.invalid/openpayables_live?sslmode=disable" },
      { OPENPAYABLES_HOSTED_LIVE_PLATFORM_WEBHOOK_SECRET: secret }, { OPENPAYABLES_HOSTED_LIVE_PLATFORM_WEBHOOK_SECRET: "" }, { OPENPAYABLES_HOSTED_LIVE_APPROVAL_ID: "wrong" }]) {
      expect(() => readHostedLiveConfig("connected", { ...config(), ...overrides })).toThrow();
    }
  });
  it("routes only the frozen pilot, discovering provider IDs from signed events", async () => {
    const cfg = readHostedLiveConfig("connected",config());
    expect(matchesHostedLivePilot(cfg,{id:"evt_demo",kind:"transfer",approvalId:approval,transferId:"tr_new"})).toBe(true);
    expect(matchesHostedLivePilot(cfg,{id:"evt_demo",kind:"transfer",approvalId:"other",transferId:"tr_new"})).toBe(false);
    expect(matchesHostedLivePilot(cfg,{id:"evt_demo",kind:"payout",accountId:"acct_recipient",payoutId:"po_new"})).toBe(true);
    expect((await createHostedLiveWebhookHandler("connected",{})(request())).status).toBe(503);
    const handler = createHostedLiveWebhookHandler("connected",config());
    expect((await handler(request(raw,"wrong"))).status).toBe(400);
    expect((await handler(request(Buffer.from(JSON.stringify({...event,account:"acct_other"}))))).status).toBe(200);
  });
  it("rejects wrong database, elevated roles, memberships and forbidden grants", async () => {
    const query = vi.fn().mockResolvedValue({rows:[validRole]}); const pool = {query} as unknown as Pool;
    await expect(assertHostedLiveDatabase(pool)).resolves.toBeUndefined();
    for (const overrides of [{db:"openpayables_test"},{actor:"openpayables_live_operator"},{active_actor:"postgres"},{elevated:true},{memberships:true},{database_create:true},{schema_create:true},{unexpected_writes:1},{required_grants:false}]) {
      query.mockResolvedValueOnce({rows:[{...validRole,...overrides}]});
      await expect(assertHostedLiveDatabase(pool)).rejects.toThrow();
    }
  });
  it("refuses execution by the webhook role before provider preflight or ledger insert", async () => {
    const query = vi.fn().mockResolvedValue({rows:[validRole]});
    const provider = {mode:"live" as const,preflight:vi.fn(),sendOnce:vi.fn(),retrieve:vi.fn()};
    await expect(new LivePilotTransferLedger({query} as unknown as Pool).execute({approvalId:approval,recipientAccountId:"acct_recipient",amountCents:500,executionReference:"fixture"},provider)).rejects.toThrow(/Dedicated pilot/);
    expect(query).toHaveBeenCalledTimes(1); expect(provider.preflight).not.toHaveBeenCalled(); expect(provider.sendOnce).not.toHaveBeenCalled();
  });
});
