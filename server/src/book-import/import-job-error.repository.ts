import { Injectable } from '@nestjs/common';
import { BookCsvRow, ImportJobErrorDto } from './interfaces/import-jobs.dto.js';
import { DatabaseService } from '../database/database.service.js';
import { ImportJobErrorsQueryDto } from './dto/import-jobs.dto.js';

export interface SaveImportJobErrorParams {
  jobId: string;
  rowNumber: number;
  field: string | null;
  message: string;
  rawRow: BookCsvRow;
}

@Injectable()
export class ImportJobErrorRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async saveErrors(errors: SaveImportJobErrorParams[]): Promise<void> {
    if (errors.length === 0) {
      return;
    }

    const values: unknown[] = [];
    const placeholders: string[] = [];

    errors.forEach((error, index) => {
      const offset = index * 5;

      placeholders.push(
        `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`,
      );

      values.push(
        error.jobId,
        error.rowNumber,
        error.field,
        error.message,
        JSON.stringify(error.rawRow),
      );
    });

    await this.databaseService.query(
      `
        INSERT INTO import_job_errors (job_id,
                                       row_number,
                                       field,
                                       message,
                                       raw_row)
        VALUES
        ${placeholders.join(', ')};
    `,
      values,
    );
  }

  async findImportJobErrorsByJobId(
    jobId: string,
    query: ImportJobErrorsQueryDto,
  ): Promise<ImportJobErrorDto[]> {
    const { limit, offset } = query;
    const result = await this.databaseService.query<ImportJobErrorDto>(
      `
        SELECT id,
               job_id     AS "jobId",
               row_number AS "rowNumber",
               field,
               message,
               raw_row    AS "rawRow",
               created_at AS "createdAt"
        FROM import_job_errors
        WHERE job_id = $1
        ORDER BY row_number ASC
        LIMIT $2 OFFSET $3;
    `,
      [jobId, limit, offset],
    );

    return result.rows.map((row) => ({
      id: row.id,
      jobId: row.jobId,
      rowNumber: row.rowNumber,
      field: row.field,
      message: row.message,
      rawRow: row.rawRow,
      createdAt: row.createdAt,
    }));
  }
}
