import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  CreateImportJobParams,
  CsvUpload,
} from './interfaces/import-jobs.dto.js';
import { ImportJobsRepository } from './import-jobs.repository.js';
import { MEMBER_IMPORT_MAX_FILE_SIZE } from './books-import.constants.dto.js';
import { BookImportProcessor } from './book-import.processor.js';

@Injectable()
export class BookImportService {
  private readonly logger = new Logger(BookImportProcessor.name);

  constructor(
    private readonly importJobsRepository: ImportJobsRepository,
    private readonly bookImportProcessor: BookImportProcessor,
  ) {}

  async createImportJob(
    params: CreateImportJobParams,
  ): Promise<{ jobId: string }> {
    this.validateFile(params.file);

    const importJob = await this.importJobsRepository.createImportJob({
      createdBy: params.createdBy,
      fileName: params?.file?.originalname,
    });

    void this.bookImportProcessor
      .processImportJob({ jobId: importJob.id, file: params.file?.buffer })
      .catch((error: unknown) => {
        this.logger.error(`Import job ${importJob.id} failed`, error);
      });

    return {
      jobId: importJob.id,
    };
  }

  private validateFile(
    file: Express.Multer.File | undefined,
  ): asserts file is CsvUpload {
    if (!file?.originalname?.trim()) {
      throw new BadRequestException('File name is required');
    }

    if (!file || file.size === 0) {
      throw new BadRequestException('Uploaded file is empty');
    }

    if (file.size > MEMBER_IMPORT_MAX_FILE_SIZE) {
      throw new BadRequestException('Uploaded file is too large');
    }

    const isCsvExtension = file.originalname.toLowerCase().endsWith('.csv');
    const isCsvMimeType = file.mimetype === 'text/csv';

    if (!isCsvExtension || !isCsvMimeType) {
      throw new BadRequestException('Only CSV files are allowed');
    }
  }
}
