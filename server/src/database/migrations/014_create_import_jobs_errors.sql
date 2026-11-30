BEGIN;

CREATE TABLE import_job_errors
(
    id         BIGSERIAL PRIMARY KEY,
    job_id     UUID        NOT NULL,
    row_number INTEGER     NOT NULL,
    field      VARCHAR(100),
    message    TEXT        NOT NULL,
    raw_row    JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT fk_import_job_errors_job_id
        FOREIGN KEY (job_id)
            REFERENCES import_jobs (id)
            ON DELETE CASCADE,

    CONSTRAINT chk_import_job_errors_row_number
        CHECK (row_number > 0)
);

CREATE INDEX idx_import_job_errors_job_id
    ON import_job_errors (job_id);

CREATE INDEX idx_import_job_errors_job_id_row_number
    ON import_job_errors (job_id, row_number);

COMMIT;