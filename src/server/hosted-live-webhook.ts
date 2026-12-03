import { Pool } from "pg";
import { pilotIdempotencyKey } from "../payments/stripe/live-transfer.js";
import { LivePilotTransferLedger } from "../storage/postgres/live-pilot-transfer.js";
import { handlePilotEvent } from "./live-pilot-webhook.js";
import type { EventScope, PilotEvent } from "./live-pilot-events.js";
import { createLiveWebhookHandler } from "./live-webhook-adapter.js";

interface HostedLiveConfig {
  databaseUrl: string;
  key: string;
  payer: string;
  recipient: string;
  approval: string;
  secret: string;
}

/** No provider write key, no transfer/payout IDs before the first attempt. */
export function readHostedLiveConfig(scope: EventScope, env: NodeJS.ProcessEnv): HostedLiveConfig {
  const databaseUrl = env.OPENPAYABLES_HOSTED_LIVE_DATABASE_URL;
  const key = env.OPENPAYABLES_HOSTED_LIVE_STRIPE_READ_KEY;
  const payer = env.OPENPAYABLES_HOSTED_LIVE_PLATFORM_ACCOUNT_ID;
  const recipient = env.OPENPAYABLES_HOSTED_LIVE_RECIPIENT_ACCOUNT_ID;
  const approval = env.OPENPAYABLES_HOSTED_LIVE_APPROVAL_ID;
  const platform = env.OPENPAYABLES_HOSTED_LIVE_PLATFORM_WEBHOOK_SECRET;
  const connected = env.OPENPAYABLES_HOSTED_LIVE_CONNECTED_WEBHOOK_SECRET;
  const secret = scope === "platform" ? platform : connected;
  if (env.OPENPAYABLES_HOSTED_LIVE_CONFIRM !== "YES_HOSTED_LIVE_OBSERVATIONS_ONLY" ||
      env.OPENPAYABLES_HOSTED_SANDBOX_CONFIRM || !databaseUrl || !key || !/^rk_live_.+$/.test(key) ||
      !payer || !/^acct_[A-Za-z0-9]+$/.test(payer) || !recipient || !/^acct_[A-Za-z0-9]+$/.test(recipient) ||
      recipient === payer || !approval || !platform || !/^whsec_.+$/.test(platform) ||
      !connected || !/^whsec_.+$/.test(connected) || platform === connected || !secret) {
    throw new Error("Dedicated hosted LIVE observation configuration required");
  }
  pilotIdempotencyKey(approval);
  const url = new URL(databaseUrl);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname ||
      url.pathname !== "/openpayables_live" || url.username !== "openpayables_live_webhook" ||
      !url.password || url.search || url.hash) throw new Error("Dedicated hosted LIVE database URL required");
  return { databaseUrl, key, payer, recipient, approval, secret };
}

/** Fail closed on unexpected role memberships, DDL or ledger mutation grants. */
export async function assertHostedLiveDatabase(pool: Pool): Promise<void> {
  const { rows } = await pool.query(`SELECT current_database() AS db, session_user AS actor, current_user AS active_actor,
    (SELECT rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls FROM pg_roles WHERE rolname=session_user) AS elevated,
    EXISTS (SELECT 1 FROM pg_auth_members WHERE member=(SELECT oid FROM pg_roles WHERE rolname=session_user)) AS memberships,
    has_database_privilege(session_user, current_database(), 'CREATE') AS database_create,
    has_schema_privilege(session_user, 'openpayables', 'CREATE') AS schema_create,
    (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='openpayables' AND c.relkind IN ('r','p','v','m','f') AND
      (has_table_privilege(session_user,c.oid,'UPDATE,DELETE,TRUNCATE,TRIGGER') OR
       (c.relname NOT IN ('live_pilot_transfer_observations','live_pilot_payout_observations') AND has_table_privilege(session_user,c.oid,'INSERT')))) AS unexpected_writes,
    has_table_privilege(session_user,'openpayables.live_pilot_approvals','SELECT') AND
    has_table_privilege(session_user,'openpayables.live_pilot_attempts','SELECT') AND
    has_table_privilege(session_user,'openpayables.live_pilot_transfer_observations','SELECT') AND
    has_table_privilege(session_user,'openpayables.live_pilot_transfer_observations','INSERT') AND
    has_table_privilege(session_user,'openpayables.live_pilot_payout_observations','SELECT') AND
    has_table_privilege(session_user,'openpayables.live_pilot_payout_observations','INSERT') AS required_grants`);
  const row = rows[0];
  if (row?.db !== "openpayables_live" || row.actor !== "openpayables_live_webhook" || row.active_actor !== row.actor ||
      row.elevated !== false || row.memberships !== false || row.database_create !== false || row.schema_create !== false ||
      row.unexpected_writes !== 0 || row.required_grants !== true) throw new Error("Restricted hosted LIVE database required");
}

export function matchesHostedLivePilot(config: HostedLiveConfig, event: PilotEvent): boolean {
  return event.kind === "transfer" ? event.approvalId === config.approval : event.accountId === config.recipient;
}

export function createHostedLiveWebhookHandler(scope: EventScope, env = process.env): (request: Request) => Promise<Response> {
  return async (request) => {
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
    let config: HostedLiveConfig;
    try { config = readHostedLiveConfig(scope, env); }
    catch { return new Response("LIVE webhook not configured", { status: 503 }); }
    return createLiveWebhookHandler({
      scope, secret: config.secret, log: (message) => console.log(message),
      reconcile: async (event) => {
        if (!matchesHostedLivePilot(config, event)) return false;
        const pool = new Pool({ connectionString: config.databaseUrl, ssl: { rejectUnauthorized: true }, max: 1,
          connectionTimeoutMillis: 5000, statement_timeout: 10000, application_name: "openpayables-hosted-live-webhook" });
        pool.on("error", () => console.error("Hosted LIVE database connection failed"));
        try {
          await assertHostedLiveDatabase(pool);
          const snapshot = await new LivePilotTransferLedger(pool, "live").status(config.approval);
          if (snapshot.instruction.platformAccountId !== config.payer || snapshot.instruction.recipientAccountId !== config.recipient) {
            throw new Error("Frozen LIVE pilot mismatch");
          }
          if (!snapshot.attempt) return false;
          return Boolean(await handlePilotEvent(pool, config.payer, config.key, event));
        } finally { await pool.end(); }
      },
    })(request);
  };
}
