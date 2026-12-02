BEGIN;

ALTER TABLE import_jobs
    ADD COLUMN error_message TEXT;

COMMIT;