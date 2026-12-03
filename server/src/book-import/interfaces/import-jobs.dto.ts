export interface ImportJob {
  id: string;
  createdBy: string;
  status: ImportJobStatus;
  totalRows: number;
  processedRows: number;
  createdRows: number;
  updatedRows: number;
  failedRows: number;
  currentStep: string | null;
  fileName: string;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ImportJobStatus =
  'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface ImportJobRow {
  id: string;
  created_by: string;
  status: ImportJobStatus;
  total_rows: number;
  processed_rows: number;
  created_rows: number;
  updated_rows: number;
  failed_rows: number;
  current_step: string | null;
  file_name: string;
  started_at: Date | null;
  finished_at: Date | null;
  created_at: Date;
  updated_at: Date;
  error_message: string;
}

export interface CreateImportJobParams {
  createdBy: string;
  file: Express.Multer.File | undefined;
}

export interface BookCsvRow {
  title: string;
  author: string;
  isbn: string;
  publishedYear: string;
  description: string;
}

export interface ProcessImportJobCommand {
  jobId: string;
  file: Buffer;
}

export type CsvRecord = Record<string, string>;
export type CsvUpload = Express.Multer.File & { buffer: Buffer };

export class ImportJobResponseDto {
  id: string;
  status: ImportJobStatus;
  fileName: string;
  totalRows: number;
  processedRows: number;
  createdRows: number;
  updatedRows: number;
  failedRows: number;
  // progress: number;
  currentStep: string;
  startedAt: Date;
  finishedAt: Date | null;
  errorMessage: string | null;
}

export class ImportJobErrorDto {
  id: string;
  jobId: string;
  rowNumber: number;
  field: string;
  message: string;
  rawRow: string;
  createdAt: Date;
}
