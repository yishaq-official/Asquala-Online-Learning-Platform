import { config } from "dotenv";
import postgres from "postgres";
import { generateRandomString, hashPassword } from "better-auth/crypto";

config({ path: ".env" });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is missing.");
}

const adminEmail = (process.env.ADMIN_EMAIL || "yishaq@asquala.com")
  .trim()
  .toLowerCase();
const adminName = (process.env.ADMIN_NAME || "Yishaq").trim();
const adminPassword = process.env.ADMIN_PASSWORD;

if (!adminPassword) {
  throw new Error(
    "ADMIN_PASSWORD environment variable is required. Example: ADMIN_PASSWORD='your-password' npm run db:seed"
  );
}

const sql = postgres(connectionString, { max: 1 });

try {
  const passwordHash = await hashPassword(adminPassword);

  const result = await sql.begin(async (tx) => {
    const existingUsers = await tx`
      SELECT id, email, role FROM "user" WHERE lower(email) = ${adminEmail} LIMIT 1
    `;

    let userId;
    let action;

    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
      await tx`
        UPDATE "user"
        SET role = 'admin', email_verified = true, updated_at = NOW()
        WHERE id = ${userId}
      `;
      action = "updated";
    } else {
      userId = generateRandomString(32);
      await tx`
        INSERT INTO "user" (id, name, email, email_verified, role, created_at, updated_at)
        VALUES (${userId}, ${adminName}, ${adminEmail}, true, 'admin', NOW(), NOW())
      `;
      action = "created";
    }

    const existingAccounts = await tx`
      SELECT id FROM account
      WHERE user_id = ${userId} AND provider_id = 'credential'
      LIMIT 1
    `;

    if (existingAccounts.length > 0) {
      await tx`
        UPDATE account
        SET password = ${passwordHash}, account_id = ${userId}, updated_at = NOW()
        WHERE id = ${existingAccounts[0].id}
      `;
    } else {
      const accountId = generateRandomString(32);
      await tx`
        INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at)
        VALUES (${accountId}, ${userId}, 'credential', ${userId}, ${passwordHash}, NOW(), NOW())
      `;
    }

    return { userId, action };
  });

  console.log(
    `Admin user ${result.action}: ${adminEmail} (id: ${result.userId}, role: admin)`
  );
} finally {
  await sql.end();
}
