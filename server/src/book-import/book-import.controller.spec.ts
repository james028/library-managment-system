import { Test, TestingModule } from '@nestjs/testing';
import { BookImportController } from './book-import.controller.js';

describe('BookImportController', () => {
  let controller: BookImportController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BookImportController],
    }).compile();

    controller = module.get<BookImportController>(BookImportController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
