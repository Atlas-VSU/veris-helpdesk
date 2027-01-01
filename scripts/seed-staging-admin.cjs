/* eslint-disable @typescript-eslint/no-require-imports -- Standalone Node staging seed script. */
const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@supabase/supabase-js");
const bcrypt = require("bcryptjs");

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_ADMIN_NAME = "QA Admin";
const DEFAULT_SAMPLE_EMAIL = "qa-client@example.com";

function printHelp() {
  console.log(`Usage: npm run seed:admin -- [options]

Seeds or updates a QA admin account in public.admins and optionally inserts
sample tickets for staging QA verification.

Environment variables (or CLI overrides):
  SUPABASE_URL          Staging Supabase project URL (required)
  SUPABASE_SECRET_KEY   Staging Supabase service-role/secret key (required)
  SEED_ADMIN_EMAIL      Admin email address (or --email <email>)
  SEED_ADMIN_PASSWORD   Admin password, min 8 chars (or --password <password>)
  SEED_ADMIN_NAME       Admin display name (default: "${DEFAULT_ADMIN_NAME}", or --name <name>)

Options:
  --email <email>            Override SEED_ADMIN_EMAIL
  --password <password>      Override SEED_ADMIN_PASSWORD
  --name <name>              Override SEED_ADMIN_NAME
  --with-sample-tickets      Insert 3 sample tickets if none exist for the sample email
  --sample-email <email>     Email used for sample tickets (default: ${DEFAULT_SAMPLE_EMAIL})
  --force-samples            Insert sample tickets even if tickets already exist for the sample email
  -h, --help                 Show this help message
`);
}

function parseArgs(argv) {
  const options = {
    help: false,
    email: undefined,
    password: undefined,
    name: undefined,
    withSampleTickets: false,
    sampleEmail: DEFAULT_SAMPLE_EMAIL,
    forceSamples: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "--with-sample-tickets") {
      options.withSampleTickets = true;
    } else if (arg === "--force-samples") {
      options.forceSamples = true;
    } else if (arg === "--email" || arg === "--password" || arg === "--name" || arg === "--sample-email") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error(`Missing value for ${arg}.`);
      }
      i += 1;
      if (arg === "--email") options.email = next;
      else if (arg === "--password") options.password = next;
      else if (arg === "--name") options.name = next;
      else if (arg === "--sample-email") options.sampleEmail = next;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return options;
}

function buildSampleTickets(sampleEmail) {
  return [
    {
      full_name: "QA Subscriber",
      email: sampleEmail,
      user_type: "subscriber",
      service: "Technical Support",
      subject: "[QA Sample] Unable to access dashboard",
      description:
        "Sample high-priority new ticket created by seed-staging-admin.cjs for QA triage testing.",
      priority: "high",
      status: "new",
      consent_given: true,
    },
    {
      full_name: "QA Student",
      email: sampleEmail,
      user_type: "student",
      service: "Account & Billing",
      subject: "[QA Sample] Verification email delayed",
      description:
        "Sample medium-priority in-progress ticket created by seed-staging-admin.cjs for reply testing.",
      priority: "medium",
      status: "in_progress",
      consent_given: true,
    },
    {
      full_name: "QA Subscriber",
      email: sampleEmail,
      user_type: "subscriber",
      service: "General Inquiry",
      subject: "[QA Sample] Documentation link updated",
      description:
        "Sample low-priority resolved ticket created by seed-staging-admin.cjs for status filter testing.",
      priority: "low",
      status: "resolved",
      consent_given: true,
    },
  ];
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const email = (options.email ?? process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = options.password ?? process.env.SEED_ADMIN_PASSWORD ?? "";
  const fullName = (options.name ?? process.env.SEED_ADMIN_NAME ?? DEFAULT_ADMIN_NAME).trim() || DEFAULT_ADMIN_NAME;
  const sampleEmail = options.sampleEmail.trim().toLowerCase();

  if (!supabaseUrl || !supabaseKey) {
    console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY before running this script.");
    process.exitCode = 1;
    return;
  }

  if (!EMAIL_PATTERN.test(email)) {
    console.error("Provide a valid admin email via SEED_ADMIN_EMAIL or --email.");
    process.exitCode = 1;
    return;
  }

  if (password.length < 8) {
    console.error("Provide an admin password (at least 8 characters) via SEED_ADMIN_PASSWORD or --password.");
    process.exitCode = 1;
    return;
  }

  if (options.withSampleTickets && !EMAIL_PATTERN.test(sampleEmail)) {
    console.error("Provide a valid email address for --sample-email.");
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const passwordHash = await bcrypt.hash(password, 12);

  const { data: admin, error: adminError } = await supabase
    .from("admins")
    .upsert(
      { email, password_hash: passwordHash, full_name: fullName },
      { onConflict: "email" }
    )
    .select("id, email, full_name")
    .single();

  if (adminError) {
    console.error("Failed to upsert QA admin account. Check Supabase credentials and migrations.");
    process.exitCode = 1;
    return;
  }

  console.log(`Seeded QA admin: ${admin.full_name} <${admin.email}> (id: ${admin.id})`);

  if (!options.withSampleTickets) {
    return;
  }

  if (!options.forceSamples) {
    const { count, error: countError } = await supabase
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("email", sampleEmail);

    if (countError) {
      console.error("Failed to check existing sample tickets. Check Supabase credentials and migrations.");
      process.exitCode = 1;
      return;
    }

    if ((count ?? 0) > 0) {
      console.log(`Skipped sample tickets: ${count} ticket(s) already exist for ${sampleEmail}. Use --force-samples to add more.`);
      return;
    }
  }

  const { data: insertedTickets, error: ticketsError } = await supabase
    .from("tickets")
    .insert(buildSampleTickets(sampleEmail))
    .select("ticket_number, status, priority");

  if (ticketsError) {
    console.error("Failed to insert sample tickets. Check enum values, triggers, and migrations.");
    process.exitCode = 1;
    return;
  }

  console.log(`Inserted ${insertedTickets.length} sample ticket(s) for ${sampleEmail}:`);
  for (const ticket of insertedTickets) {
    console.log(`  - ${ticket.ticket_number} (${ticket.status}, ${ticket.priority})`);
  }
}

main().catch((error) => {
  const message = error instanceof Error && (
    error.message.startsWith("Missing value for") ||
    error.message.startsWith("Unknown option:")
  )
    ? error.message
    : "Staging seed failed. Check arguments, credentials, migrations, and network connectivity.";
  console.error(message);
  process.exitCode = 1;
});
