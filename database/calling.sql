CREATE TABLE IF NOT EXISTS sc_sessions (
 token_hash CHAR(64) PRIMARY KEY, expires_at DATETIME NOT NULL, INDEX (expires_at)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS sc_calls (
 call_id VARCHAR(128) COLLATE utf8mb4_bin PRIMARY KEY,
 agent VARCHAR(80) NOT NULL,
 caller VARCHAR(100) NOT NULL,
 started_at DATETIME NOT NULL, updated_at DATETIME(3) NOT NULL,
 status ENUM('listening','understanding','responding','resolved','escalated','missed') NOT NULL,
 transcript JSON NOT NULL, scores JSON NULL,
 INDEX (started_at), INDEX (status, updated_at), INDEX (agent)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS sc_training (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, note VARCHAR(1000) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
