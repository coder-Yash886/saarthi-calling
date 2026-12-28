-- Apply once alongside database/calling.sql before enabling SARVAM_WEBHOOK_SECRET.
CREATE TABLE IF NOT EXISTS sc_sarvam_attempts (
 call_id VARCHAR(128) COLLATE utf8mb4_bin PRIMARY KEY,
 agent VARCHAR(80) NOT NULL, caller VARCHAR(100) NOT NULL,
 started_at DATETIME(3) NOT NULL, updated_at DATETIME(3) NOT NULL,
 status VARCHAR(24) NOT NULL, transcript JSON NOT NULL,
 phone VARCHAR(16) NOT NULL, facility_id VARCHAR(255) COLLATE utf8mb4_bin,
 do_not_call BOOLEAN NOT NULL, details JSON NOT NULL,
 INDEX(started_at), INDEX(updated_at), INDEX(phone, do_not_call),
 INDEX(facility_id, updated_at), INDEX(facility_id, do_not_call)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
