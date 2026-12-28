import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export interface StoredPayoutAccountDetails {
  telebirrPhone?: string;
  cbeAccountNumber?: string;
  cbeAccountName?: string;
  cbeBranch?: string;
}

export const payoutRequests = pgTable(
  "payout_requests",
  {
    id: text("id").primaryKey(),
    instructorId: text("instructor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amountEtb: integer("amount_etb").notNull(),
    channel: text("channel").notNull(), // 'telebirr' | 'cbe'
    accountDetails: jsonb("account_details")
      .$type<StoredPayoutAccountDetails>()
      .default({})
      .notNull(),
    status: text("status").default("pending").notNull(), // 'pending' | 'settled' | 'flagged'
    transactionRefId: text("transaction_ref_id"),
    notes: text("notes"),
    requestedAt: timestamp("requested_at").defaultNow().notNull(),
    settledAt: timestamp("settled_at"),
    settledBy: text("settled_by").references(() => user.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    index("payout_requests_instructor_id_idx").on(table.instructorId),
    index("payout_requests_status_idx").on(table.status),
    index("payout_requests_settled_by_idx").on(table.settledBy),
  ]
);

export const platformSettings = pgTable(
  "platform_settings",
  {
    id: text("id").primaryKey(), // singleton row 'default'
    instructorRoyaltyPercent: integer("instructor_royalty_percent")
      .default(85)
      .notNull(),
    platformTakeRatePercent: integer("platform_take_rate_percent")
      .default(15)
      .notNull(),
    minimumWithdrawalEtb: integer("minimum_withdrawal_etb")
      .default(500)
      .notNull(),
    payoutSchedule: text("payout_schedule").default("monthly").notNull(), // 'instant' | 'weekly' | 'monthly'
    telebirrFeeCoveredByPlatform: boolean("telebirr_fee_covered_by_platform")
      .default(true)
      .notNull(),
    updatedBy: text("updated_by").references(() => user.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("platform_settings_updated_by_idx").on(table.updatedBy)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name").notNull(),
    actorRole: text("actor_role").notNull(),
    actionType: text("action_type").notNull(),
    targetEntity: text("target_entity").notNull(),
    targetId: text("target_id").notNull(),
    summary: text("summary").notNull(),
    prevHash: text("prev_hash").notNull(),
    entryHash: text("entry_hash").notNull(),
    ipAddress: text("ip_address").default("unknown").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_action_type_idx").on(table.actionType),
    index("audit_logs_actor_id_idx").on(table.actorId),
  ]
);
