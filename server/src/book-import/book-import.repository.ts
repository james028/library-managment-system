import { Injectable } from '@nestjs/common';
import { BookCsvRow } from './interfaces/import-jobs.dto.js';
import { DatabaseService } from '../database/database.service.js';

export interface SaveBooksResult {
  createdRows: number;
  updatedRows: number;
}

@Injectable()
export class BookImportRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async saveBooksBatch(rows: BookCsvRow[]): Promise<SaveBooksResult> {
    if (rows.length === 0) {
      return {
        createdRows: 0,
        updatedRows: 0,
      };
    }

    const values: unknown[] = [];
    const placeholders: string[] = [];

    rows.forEach((row, index) => {
      const offset = index * 5;

      placeholders.push(
        `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`,
      );

      console.log(placeholders, "place", row);

      values.push(
        row.title,
        row.author,
        row.isbn,
        Number(row.publishedYear),
        row.description,
      );
    });

    const result = await this.databaseService.query<{ created: boolean }>(
      `
        INSERT INTO books (title,
                           author,
                           isbn,
                           published_year,
                           description
        )
        VALUES
        ${placeholders.join(', ')}

        ON CONFLICT (isbn)
        DO UPDATE SET
        title = EXCLUDED.title,
        author = EXCLUDED.author,
        published_year = EXCLUDED.published_year,
        description = EXCLUDED.description,
        updated_at = now()
        RETURNING
        (xmax = 0) AS created;
    `,
      values,
    );

    const createdRows = result.rows.filter((row) => row.created).length;

    return {
      createdRows,
      updatedRows: rows.length - createdRows,
    };
  }
}
