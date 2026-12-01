import { Injectable } from '@nestjs/common';
import { CsvParserService } from '../common/csv/csv-parser.service.js';
import {
  BookCsvRow,
  CsvRecord,
  ProcessImportJobCommand,
} from './interfaces/import-jobs.dto.js';
import { ImportJobsRepository } from './import-jobs.repository.js';
import { Readable } from 'stream';
import { BookValidationService } from './book-validation.service.js';
import { ImportJobErrorRepository } from './import-job-error.repository.js';
import { BookImportRepository } from './book-import.repository.js';

const BATCH_SIZE = 200;
//const BATCH_SIZE2 = 2;

@Injectable()
export class BookImportProcessor {
  constructor(
    private readonly csvParserService: CsvParserService,
    private readonly importJobRepository: ImportJobsRepository,
    private readonly bookValidationService: BookValidationService,
    private readonly importJobErrorRepository: ImportJobErrorRepository,
    private readonly bookImportRepository: BookImportRepository,
  ) {}

  async processImportJob(command: ProcessImportJobCommand): Promise<void> {
    const csvStream = Readable.from(command.file);
    const records = this.csvParserService.parseCsvStream(csvStream);

    let rowNumber = 0;

    let processedRows = 0;
    let createdRows = 0;
    let updatedRows = 0;
    let failedRows = 0;

    let batch: {
      row: BookCsvRow;
      rowNumber: number;
    }[] = [];

    for await (const record of records) {
      rowNumber += 1;

      const row = this.mapBookCsvRow(record);

      batch.push({
        row,
        rowNumber,
      });

      if (batch.length === BATCH_SIZE) {
        const result = await this.processBatch({
          jobId: command.jobId,
          batch,
        });

        processedRows += batch.length;
        createdRows += result.createdRows;
        updatedRows += result.updatedRows;
        failedRows += result.failedRows;

        await this.importJobRepository.updateProgress({
          jobId: command.jobId,
          processedRows,
          createdRows,
          updatedRows,
          failedRows,
          currentStep: 'Importing books',
        });
        //await new Promise((resolve) => setTimeout(resolve, 1000));

        batch = [];
      }
    }

    if (batch.length > 0) {
      const result = await this.processBatch({
        jobId: command.jobId,
        batch,
      });

      processedRows += batch.length;
      createdRows += result.createdRows;
      updatedRows += result.updatedRows;
      failedRows += result.failedRows;
    }

    await this.importJobRepository.completeImportJob({
      jobId: command.jobId,
      processedRows,
      createdRows,
      updatedRows,
      failedRows,
    });
  }

  private async processBatch(params: {
    jobId: string;
    batch: {
      row: BookCsvRow;
      rowNumber: number;
    }[];
  }): Promise<{
    createdRows: number;
    updatedRows: number;
    failedRows: number;
  }> {
    const validRows: BookCsvRow[] = [];
    const invalidRows: {
      row: BookCsvRow;
      rowNumber: number;
      errors: {
        field: string | null;
        message: string;
      }[];
    }[] = [];

    params.batch.forEach((item) => {
      const validation = this.bookValidationService.validateRow(item.row);

      if (validation.isValid) {
        validRows.push(item.row);
      } else {
        invalidRows.push({
          row: item.row,
          rowNumber: item.rowNumber,
          errors: validation.errors,
        });
      }
    });

    const saveResult =
      await this.bookImportRepository.saveBooksBatch(validRows);

    await this.importJobErrorRepository.saveErrors(
      invalidRows.flatMap((invalidRow) =>
        invalidRow.errors.map((error) => ({
          jobId: params.jobId,
          rowNumber: invalidRow.rowNumber,
          field: error.field,
          message: error.message,
          rawRow: invalidRow.row,
        })),
      ),
    );

    return {
      createdRows: saveResult.createdRows,
      updatedRows: saveResult.updatedRows,
      failedRows: invalidRows.length,
    };
  }

  private mapBookCsvRow(record: CsvRecord): BookCsvRow {
    return {
      title: record.title ?? '',
      author: record.author ?? '',
      isbn: record.isbn ?? '',
      publishedYear: record.published_year ?? '',
    };
  }
}
