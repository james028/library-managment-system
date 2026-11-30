import { Test, TestingModule } from '@nestjs/testing';
import { BookImportService } from './book-import.service';

describe('BookImportService', () => {
  let service: BookImportService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BookImportService],
    }).compile();

    service = module.get<BookImportService>(BookImportService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
