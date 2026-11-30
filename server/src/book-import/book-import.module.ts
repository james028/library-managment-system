import { Module } from '@nestjs/common';
import { BookImportController } from './book-import.controller.js';
import { BookImportService } from './book-import.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { BookImportRepository } from './book-import.repository.js';
import { ImportJobsRepository } from './import-jobs.repository.js';

@Module({
  imports: [AuthModule],
  controllers: [BookImportController],
  providers: [BookImportService, BookImportRepository, ImportJobsRepository]
})
export class BookImportModule {}
