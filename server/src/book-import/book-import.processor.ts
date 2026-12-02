import {
  BadRequestException,
  Inject,
  Injectable
} from '@nestjs/common';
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
import {
  bookImportConfig,
  type BookImportConfigType,
} from './book-import.config.js';
import { CsvError } from 'csv-parse';

@Injectable()
export class BookImportProcessor {
  private readonly batchSize: number;

  constructor(
    @Inject(bookImportConfig.KEY)
    private readonly bookConfig: BookImportConfigType,
    private readonly csvParserService: CsvParserService,
    private readonly importJobRepository: ImportJobsRepository,
    private readonly bookValidationService: BookValidationService,
    private readonly importJobErrorRepository: ImportJobErrorRepository,
    private readonly bookImportRepository: BookImportRepository,
  ) {
    this.batchSize = this.bookConfig.batchSize;
  }

  async processImportJob(command: ProcessImportJobCommand): Promise<void> {
    const seenIsbns = new Map<string, number>();

    try {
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

        if (batch.length === this.batchSize) {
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
          seenIsbns,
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
    } catch (error) {
      await this.importJobRepository.failImportJob({
        jobId: command.jobId,
        message: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof CsvError) {
        throw new BadRequestException(`Invalid CSV file: ${error.message}`);
      }
      throw error;
    }
  }

  private async processBatch(params: {
    jobId: string;
    batch: { row: BookCsvRow; rowNumber: number }[];
    seenIsbns?: Map<string, number>;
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
      const errors = [...validation.errors];

      if (validation.isValid) {
        const firstRow = params.seenIsbns?.get(item.row.isbn);

        if (firstRow !== undefined) {
          errors.push({
            field: 'isbn',
            message: `Duplicate ISBN in file (first seen in row ${firstRow})`,
          });
          invalidRows.push({
            row: item.row,
            rowNumber: item.rowNumber,
            errors,
          });
        } else {
          params.seenIsbns?.set(item.row.isbn, item.rowNumber);
          validRows.push(item.row);
        }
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
    const normalizeIsbn = (value: string): string => {
      return value.replace(/[\s-]/g, '');
    };

    return {
      title: record.title ?? '',
      author: record.author ?? '',
      isbn: normalizeIsbn(record.isbn) ?? '',
      publishedYear: record.published_year ?? '',
      description: record.description ?? '',
    };
  }
}
