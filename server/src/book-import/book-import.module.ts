import { Module } from '@nestjs/common';
import { BookImportController } from './book-import.controller.js';
import { BookImportService } from './book-import.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { BookImportRepository } from './book-import.repository.js';
import { ImportJobsRepository } from './import-jobs.repository.js';
import { CsvModule } from '../common/csv/csv.module.js';
import { BookImportProcessor } from './book-import.processor.js';
import { BookValidationService } from './book-validation.service.js';
import { ImportJobErrorRepository } from './import-job-error.repository.js';
import { bookImportConfig } from './book-import.config.js';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [AuthModule, CsvModule, ConfigModule.forFeature(bookImportConfig)],
  controllers: [BookImportController],
  providers: [
    BookImportService,
    BookImportRepository,
    ImportJobsRepository,
    BookImportProcessor,
    BookValidationService,
    ImportJobErrorRepository,
  ],
})
export class BookImportModule {}
