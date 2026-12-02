/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node runner. */
const { createClient } = require("@supabase/supabase-js");
const { runReplyAttachmentCleanup } = require("../lib/reply-attachment-cleanup.cjs");

async function main() {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in the runner environment.");
    process.exitCode = 1;
    return;
  }

  const result = await runReplyAttachmentCleanup(createClient(url, key, {
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(30_000) }),
    },
  }));
  console.log("Reply attachment cleanup", result);
  if (result.failed > 0) process.exitCode = 1;
}

main().catch(() => {
  console.error("Could not run reply attachment cleanup. Check credentials, migrations, and database availability.");
  process.exitCode = 1;
});
