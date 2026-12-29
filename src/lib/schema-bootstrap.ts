import type { Pool } from "mysql2/promise";

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS sc_accounts (
    email VARCHAR(254) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(161) NOT NULL,
    approved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_member_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX(expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_roles (
    email VARCHAR(254) PRIMARY KEY,
    access_role ENUM('Admin','Manager','Calling Agent') NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    expires_at DATETIME NOT NULL,
    INDEX(expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_calls (
    call_id VARCHAR(128) COLLATE utf8mb4_bin PRIMARY KEY,
    agent VARCHAR(80) NOT NULL,
    caller VARCHAR(100) NOT NULL,
    started_at DATETIME NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    status ENUM('listening','understanding','responding','resolved','escalated','missed') NOT NULL,
    transcript JSON NOT NULL,
    scores JSON NULL,
    INDEX(started_at),
    INDEX(status, updated_at),
    INDEX(agent)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_training (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    note VARCHAR(1000) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_sarvam_attempts (
    call_id VARCHAR(128) COLLATE utf8mb4_bin PRIMARY KEY,
    agent VARCHAR(80) NOT NULL,
    caller VARCHAR(100) NOT NULL,
    started_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    status VARCHAR(24) NOT NULL,
    transcript JSON NOT NULL,
    phone VARCHAR(16) NOT NULL,
    facility_id VARCHAR(255) COLLATE utf8mb4_bin,
    do_not_call BOOLEAN NOT NULL,
    details JSON NOT NULL,
    INDEX(started_at),
    INDEX(updated_at),
    INDEX(phone, do_not_call),
    INDEX(facility_id, updated_at),
    INDEX(facility_id, do_not_call)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_leads (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(16) UNIQUE NOT NULL,
    status ENUM('Hot','Warm','Cold','Converted') NOT NULL,
    consent BOOLEAN NOT NULL DEFAULT FALSE,
    followup DATETIME NULL,
    INDEX(followup),
    INDEX(status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_campaigns (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    segment ENUM('Hot','Warm','Cold') NOT NULL,
    state ENUM('Draft','Running','Paused') NOT NULL DEFAULT 'Draft'
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_otp_codes (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    identifier VARCHAR(254) NOT NULL,
    code_hash CHAR(64) NOT NULL,
    purpose ENUM('LOGIN','PASSWORD_RESET') NOT NULL,
    expires_at DATETIME NOT NULL,
    consumed_at DATETIME NULL,
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_otp_lookup (identifier, purpose, expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_contact_messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_contact_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sc_audit_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    actor VARCHAR(254) NOT NULL,
    action VARCHAR(64) NOT NULL,
    target VARCHAR(255) NOT NULL DEFAULT '',
    details JSON NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_created (created_at),
    INDEX idx_audit_action (action)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

const globalSchema = globalThis as typeof globalThis & {
  scSchemaReady?: Promise<void>;
};

export async function ensureSchema(pool: Pool): Promise<void> {
  if (!globalSchema.scSchemaReady) {
    globalSchema.scSchemaReady = (async () => {
      for (const sql of SCHEMA_STATEMENTS) {
        await pool.query(sql);
      }
    })().catch((err) => {
      globalSchema.scSchemaReady = undefined;
      throw err;
    });
  }
  return globalSchema.scSchemaReady;
}

export async function recordAudit(
  pool: Pool,
  actor: string,
  action: string,
  target = "",
  details: Record<string, unknown> | null = null,
): Promise<void> {
  try {
    await pool.execute(
      "INSERT INTO sc_audit_logs (actor, action, target, details) VALUES (?, ?, ?, ?)",
      [
        actor.slice(0, 254),
        action.slice(0, 64),
        target.slice(0, 255),
        details ? JSON.stringify(details) : null,
      ],
    );
  } catch {
    // Non-blocking audit write so primary user action is not lost if audit table is unavailable
  }
}
