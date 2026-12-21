import fs from "fs";
import path from "path";
import crypto from "crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI in .env.local");
  process.exit(1);
}

const ALL_PERMISSIONS = [
  "notifications:view",
  "notifications:send",
  "notifications:manage",
  "finance:view",
  "finance:export",
  "articles:view",
  "articles:create",
  "articles:publish",
  "workshops:view",
  "workshops:manage",
  "hr:view",
  "hr:manage",
  "users:view",
  "users:manage",
  "roles:manage",
  "audit:view",
];

const DEFAULT_ROLES = [
  {
    key: "ceo",
    label: "CEO",
    description: "Full unrestricted access to every tab, role, and audit log.",
    permissions: ALL_PERMISSIONS,
    isSystem: true,
    isLocked: true,
  },
  {
    key: "admin",
    label: "Admin",
    description:
      "Operations administrator with push, articles, workshops, and user visibility.",
    permissions: [
      "notifications:view",
      "notifications:send",
      "notifications:manage",
      "articles:view",
      "articles:create",
      "articles:publish",
      "workshops:view",
      "workshops:manage",
      "users:view",
      "audit:view",
    ],
    isSystem: true,
    isLocked: false,
  },
  {
    key: "hr",
    label: "HR",
    description: "Human Resources access for team management and user directory.",
    permissions: ["hr:view", "hr:manage", "users:view"],
    isSystem: true,
    isLocked: false,
  },
  {
    key: "guest_writer",
    label: "Guest Writer",
    description: "Can view articles and create drafts without publishing.",
    permissions: ["articles:view", "articles:create"],
    isSystem: true,
    isLocked: false,
  },
];

function generateTempPassword(prefix) {
  return `${prefix}!${crypto.randomBytes(6).toString("base64url")}`;
}

async function main() {
  await mongoose.connect(MONGODB_URI, { bufferCommands: false });
  const db = mongoose.connection.db;
  const rolesCol = db.collection("roles");
  const usersCol = db.collection("users");
  const auditCol = db.collection("audit_logs");

  const now = new Date();

  // 1. Seed default roles
  for (const role of DEFAULT_ROLES) {
    await rolesCol.updateOne(
      { key: role.key },
      {
        $setOnInsert: {
          ...role,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true }
    );
    console.log(`[role] ensured: ${role.key}`);
  }

  // 2. Seed CEO and HR accounts
  const accounts = [
    {
      email: process.env.SEED_CEO_EMAIL || "ceo@thegoodnews.me",
      username: "ceo",
      firstName: "Chief",
      lastName: "Executive",
      role: "ceo",
      password: process.env.SEED_CEO_PASSWORD || generateTempPassword("TgnCeo"),
    },
    {
      email: process.env.SEED_HR_EMAIL || "hr@thegoodnews.me",
      username: "hr",
      firstName: "HR",
      lastName: "Manager",
      role: "hr",
      password: process.env.SEED_HR_PASSWORD || generateTempPassword("TgnHr"),
    },
  ];

  for (const acc of accounts) {
    const existing = await usersCol.findOne({ email: acc.email });
    if (existing) {
      // Ensure role & override arrays exist without overwriting password
      await usersCol.updateOne(
        { _id: existing._id },
        {
          $set: {
            role: acc.role,
            extraPermissions: Array.isArray(existing.extraPermissions)
              ? existing.extraPermissions
              : [],
            deniedPermissions: Array.isArray(existing.deniedPermissions)
              ? existing.deniedPermissions
              : [],
          },
        }
      );
      console.log(
        `[user] already exists (kept existing password): ${acc.email} (role: ${acc.role})`
      );
      continue;
    }

    const hashedPassword = await bcrypt.hash(acc.password, 10);
    const insertRes = await usersCol.insertOne({
      username: acc.username,
      email: acc.email,
      firstName: acc.firstName,
      lastName: acc.lastName,
      role: acc.role,
      password: hashedPassword,
      emailVerified: true,
      extraPermissions: [],
      deniedPermissions: [],
      imageURL: "",
      recentlyReadArticles: [],
      createdAt: now,
      updatedAt: now,
    });

    await auditCol.insertOne({
      actorId: null,
      actorEmail: "system-seed",
      actorRole: "system",
      action: "ACCOUNT_SEEDED",
      targetType: "user",
      targetId: insertRes.insertedId.toString(),
      targetLabel: acc.email,
      details: `Seeded ${acc.role.toUpperCase()} account (${acc.email})`,
      metadata: { role: acc.role },
      createdAt: now,
    });

    console.log(
      `[user] CREATED -> email: ${acc.email} | role: ${acc.role} | temp password: ${acc.password}`
    );
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seed failed:", err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
