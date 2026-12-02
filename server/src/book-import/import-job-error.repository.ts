import { Injectable } from '@nestjs/common';
import { BookCsvRow } from './interfaces/import-jobs.dto.js';
import { DatabaseService } from '../database/database.service.js';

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

  async saveErrors(
    errors: SaveImportJobErrorParams[],
  ): Promise<void> {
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
}
