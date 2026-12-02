import { registerAs } from '@nestjs/config';

export const BOOK_IMPORT_CONFIG = 'BOOK_IMPORT_CONFIG';

export const bookImportConfig = registerAs(
  BOOK_IMPORT_CONFIG,
  () => {
    const raw = process.env.BOOK_IMPORT_BATCH_SIZE ?? '200';
    const parsed = Number(raw);

    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
      throw new Error(`Invalid BOOK_IMPORT_BATCH_SIZE: ${raw}`);
    }

    return {
      batchSize: parsed,
    };
  },
);

export type BookImportConfigType = ReturnType<typeof bookImportConfig>;