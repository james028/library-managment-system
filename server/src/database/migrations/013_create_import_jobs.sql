-- create_import_jobs_table.up.sql

BEGIN;

CREATE TYPE import_job_status AS ENUM (
    'queued',
    'processing',
    'completed',
    'failed',
    'cancelled'
    );

CREATE TABLE import_jobs
(
    id             UUID PRIMARY KEY           DEFAULT gen_random_uuid(),

    created_by     UUID              NOT NULL,

    status         import_job_status NOT NULL DEFAULT 'queued',

    total_rows     INTEGER           NOT NULL DEFAULT 0,
    processed_rows INTEGER           NOT NULL DEFAULT 0,
    created_rows   INTEGER           NOT NULL DEFAULT 0,
    updated_rows   INTEGER           NOT NULL DEFAULT 0,
    failed_rows    INTEGER           NOT NULL DEFAULT 0,

    current_step   VARCHAR(100),

    file_name      VARCHAR(255)      NOT NULL,

    started_at     TIMESTAMPTZ,
    finished_at    TIMESTAMPTZ,

    created_at     TIMESTAMPTZ       NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ       NOT NULL DEFAULT now(),

    CONSTRAINT fk_import_jobs_created_by
        FOREIGN KEY (created_by)
            REFERENCES users (id)
            ON DELETE CASCADE
);

CREATE INDEX idx_import_jobs_status
    ON import_jobs (status);

CREATE INDEX idx_import_jobs_created_by_created_at
    ON import_jobs (created_by, created_at DESC);

CREATE INDEX idx_import_jobs_active_jobs
    ON import_jobs (status)
    WHERE status IN ('queued', 'processing');

COMMIT;