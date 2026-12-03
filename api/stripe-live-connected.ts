import { createHostedLiveWebhookHandler } from "../src/server/hosted-live-webhook.js";

export default { fetch: createHostedLiveWebhookHandler("connected") };
