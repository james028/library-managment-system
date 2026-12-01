import { Module } from '@nestjs/common';
import { MembersController } from './members.controller.js';
import { MembersService } from './members.service.js';
import { MembersRepository } from './members.repository.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersRepository } from '../users/users.repository.js';
import { CsvParserService } from '../common/csv/csv-parser.service.js';
import { CsvModule } from '../common/csv/csv.module.js';

@Module({
  imports: [AuthModule, CsvModule],
  controllers: [MembersController],
  providers: [
    MembersService,
    MembersRepository,
    UsersRepository,
    CsvParserService,
  ],
})
export class MembersModule {}
