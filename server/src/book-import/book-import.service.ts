import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateImportJobParams } from './dto/import-jobs.dto.js';
import { ImportJobsRepository } from './import-jobs.repository.js';
import { MEMBER_IMPORT_MAX_FILE_SIZE } from './books-import.constants.dto.js';

@Injectable()
export class BookImportService {
  constructor(private readonly importJobsRepository: ImportJobsRepository) {}

  async createImportJob(
    params: CreateImportJobParams,
  ): Promise<{ jobId: string }> {
    this.validateFile(params.file);

    const importJob = await this.importJobsRepository.createImportJob({
      createdBy: params.createdBy,
      fileName: params?.file?.originalname,
    });

    return {
      jobId: importJob.id,
    };
  }

  private validateFile(file: Express.Multer.File | undefined): void {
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
      console.log("aaa");
      throw new BadRequestException('Only CSV files are allowed');
    }
  }
}
