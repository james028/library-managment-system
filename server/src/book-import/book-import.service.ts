import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateImportJobParams,
  CsvUpload,
  ImportJobErrorDto,
  ImportJobResponseDto,
  ImportJobRow,
} from './interfaces/import-jobs.dto.js';
import { ImportJobsRepository } from './import-jobs.repository.js';
import { MEMBER_IMPORT_MAX_FILE_SIZE } from './books-import.constants.dto.js';
import { BookImportProcessor } from './book-import.processor.js';
import { ImportJobErrorRepository } from './import-job-error.repository.js';
import { ImportJobErrorsQueryDto } from './dto/import-jobs.dto.js';

@Injectable()
export class BookImportService {
  private readonly logger = new Logger(BookImportProcessor.name);

  constructor(
    private readonly importJobsRepository: ImportJobsRepository,
    private readonly bookImportProcessor: BookImportProcessor,
    private readonly importJobErrorRepository: ImportJobErrorRepository,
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

  async getImportJobById(jobId: string): Promise<ImportJobResponseDto> {
    const importJob = await this.importJobsRepository.findImportJobById(jobId);

    if (!importJob) {
      throw new NotFoundException(`Import job ${jobId} not found`);
    }

    return this.toImportJobResponse(importJob);
  }

  async getImportJobErrors(
    jobId: string,
    query: ImportJobErrorsQueryDto,
  ): Promise<ImportJobErrorDto[]> {
    return this.importJobErrorRepository.findImportJobErrorsByJobId(
      jobId,
      query,
    );
  }

  private toImportJobResponse(importJob: ImportJobRow): ImportJobResponseDto {
    return <ImportJobResponseDto>{
      id: importJob.id,
      status: importJob.status,
      fileName: importJob.file_name,
      totalRows: importJob.total_rows,
      processedRows: importJob.processed_rows,
      createdRows: importJob.created_rows,
      updatedRows: importJob.updated_rows,
      failedRows: importJob.failed_rows,
      currentStep: importJob.current_step,
      startedAt: importJob.started_at,
      finishedAt: importJob.finished_at,
      errorMessage: importJob.error_message,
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
