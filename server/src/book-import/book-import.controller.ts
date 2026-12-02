import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import {
  CurrentUser,
  type CurrentUserPayload,
} from '../common/decorators/current-user.decorator.js';
import {
  MEMBER_IMPORT_ALLOWED_MIME_TYPES,
  MEMBER_IMPORT_FILE_FIELD,
  MEMBER_IMPORT_MAX_FILE_SIZE,
} from './books-import.constants.dto.js';
import { BookImportService } from './book-import.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guards.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@Controller('books')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('librarian')
@ApiBearerAuth()
@ApiTags('Book Copies')
export class BookImportController {
  constructor(private readonly bookImportService: BookImportService) {}

  @Post('import')
  @UseInterceptors(
    FileInterceptor(MEMBER_IMPORT_FILE_FIELD, {
      limits: {
        fileSize: MEMBER_IMPORT_MAX_FILE_SIZE,
      },
      fileFilter: (_req, file, callback) => {
        const isValid = MEMBER_IMPORT_ALLOWED_MIME_TYPES.includes(
          file.mimetype,
        );

        callback(
          isValid
            ? null
            : new BadRequestException('Only CSV files are allowed'),
          isValid,
        );
      },
    }),
  )
  importBooks(
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<{
    jobId: string;
  }> {
    return this.bookImportService.createImportJob({
      createdBy: user.userId,
      file: file,
    });
  }

  // @Get(':id')
  // getImportJob(
  //   @Param('id', ParseUUIDPipe) id: string,
  // ): Promise<ImportJobResponseDto> {
  //   return this.importJobsService.getImportJobById(id);
  // }
}
