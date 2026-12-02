import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { ImportJob, ImportJobRow } from './interfaces/import-jobs.dto.js';

@Injectable()
export class ImportJobsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async createImportJob(params: {
    createdBy: string;
    fileName: string | undefined;
  }): Promise<ImportJob> {
    const result = await this.databaseService.query<ImportJobRow>(
      `
        INSERT INTO import_jobs (
          created_by,
          status,
          total_rows,
          processed_rows,
          created_rows,
          updated_rows,
          failed_rows,
          current_step,
          file_name
        )
        VALUES (
          $1,
          'queued',
          0,
          0,
          0,
          0,
          0,
          'Waiting for processing',
          $2
        )
        RETURNING
          id,
          created_by,
          status,
          total_rows,
          processed_rows,
          created_rows,
          updated_rows,
          failed_rows,
          current_step,
          file_name,
          started_at,
          finished_at,
          created_at,
          updated_at;
      `,
      [params.createdBy, params.fileName],
    );

    const row = result.rows[0];

    return this.mapRowToImportJob(row);
  }

  //narazie nie uzywac bo inne podejscie do zmiany statusów
  async startImportJob(params: {
    jobId: string;
    totalRows: number;
  }): Promise<void> {
    await this.databaseService.query(
      `
      UPDATE import_jobs
      SET
        status = 'processing',
        total_rows = $2,
        processed_rows = 0,
        current_step = 'Validating and importing rows',
        started_at = now(),
        updated_at = now()
      WHERE id = $1;
    `,
      [
        params.jobId,
        params.totalRows,
      ],
    );
  }

  async updateProgress(params: {
    jobId: string;
    processedRows: number;
    createdRows: number;
    updatedRows: number;
    failedRows: number;
    currentStep: string;
  }): Promise<void> {
    // const progress = this.calculateProgress(
    //   params.processedRows,
    //   // Musisz mieć totalRows — najlepiej pobrać job wcześniej
    //   // albo przekazać totalRows do metody.
    // );

    //let progress = 2;
    //dorobić kolumne progress, ktora bedzie przelicznikiem

    await this.databaseService.query(
      `
      UPDATE import_jobs
      SET
        processed_rows = $2,
        created_rows = $3,
        updated_rows = $4,
        failed_rows = $5,
        current_step = $6,
        updated_at = now()
      WHERE id = $1;
    `,
      [
        params.jobId,
        params.processedRows,
        params.createdRows,
        params.updatedRows,
        params.failedRows,
        params.currentStep,
        //progress,
      ],
    );
  }

  async completeImportJob(params: {
    jobId: string;
    processedRows: number;
    createdRows: number;
    updatedRows: number;
    failedRows: number;
  }): Promise<void> {

    //progress = 100
    //jesli dodam kolumne progress to tutaj na sztywno 100
    await this.databaseService.query(
      `
      UPDATE import_jobs
      SET
        status = 'completed',
        processed_rows = $2,
        created_rows = $3,
        updated_rows = $4,
        failed_rows = $5,
        current_step = 'Completed',
        finished_at = now(),
        updated_at = now()
      WHERE id = $1;
    `,
      [
        params.jobId,
        params.processedRows,
        params.createdRows,
        params.updatedRows,
        params.failedRows,
      ],
    );
  }

  async failImportJob(params: {
    jobId: string;
    message: string;
  }): Promise<void> {
    await this.databaseService.query(
      `
      UPDATE import_jobs
      SET
        status = 'failed',
        current_step = 'Failed',
        error_message = $2,
        finished_at = now(),
        updated_at = now()
      WHERE id = $1;
    `,
      [params.jobId, params.message],
    );
  }

  async findImportJobById(
    jobId: string,
  ): Promise<any | null> {
    const result = await this.databaseService.query(
      `
      SELECT
        id,
        status,
        file_name,
        total_rows,
        processed_rows,
        created_rows,
        updated_rows,
        failed_rows,
        progress,
        current_step,
        started_at,
        finished_at,
        error_message
      FROM import_jobs
      WHERE id = $1;
    `,
      [jobId],
    );

    return result.rows[0] ?? null;
  }

  // async getImportJobById(jobId: string): Promise<ImportJobResponseDto> {
  //   const importJob = await this.importJobsRepository.findImportJobById(jobId);
  //
  //   if (!importJob) {
  //     throw new NotFoundException(`Import job ${jobId} not found`);
  //   }
  //
  //   return this.toImportJobResponse(importJob);
  // }
  //
  // private toImportJobResponse(
  //   importJob: ImportJobRow,
  // ): ImportJobResponseDto {
  //   return {
  //     id: importJob.id,
  //     status: importJob.status,
  //     fileName: importJob.file_name,
  //     totalRows: importJob.total_rows,
  //     processedRows: importJob.processed_rows,
  //     createdRows: importJob.created_rows,
  //     updatedRows: importJob.updated_rows,
  //     failedRows: importJob.failed_rows,
  //     progress: importJob.progress,
  //     currentStep: importJob.current_step,
  //     startedAt: importJob.started_at,
  //     finishedAt: importJob.finished_at,
  //     errorMessage: importJob.error_message,
  //   };
  // }


//   export class ImportJobResponseDto {
//   id: string;
//
//   status: ImportJobStatus;
//
//   fileName: string;
//
//   totalRows: number;
//
//   processedRows: number;
//
//   createdRows: number;
//
//   updatedRows: number;
//
//   failedRows: number;
//
//   progress: number;
//
//   currentStep: string;
//
//   startedAt: Date;
//
//   finishedAt: Date | null;
//
//   errorMessage: string | null;
// }

  private mapRowToImportJob(row: ImportJobRow): ImportJob {
    return {
      id: row.id,
      createdBy: row.created_by,
      status: row.status,
      totalRows: row.total_rows,
      processedRows: row.processed_rows,
      createdRows: row.created_rows,
      updatedRows: row.updated_rows,
      failedRows: row.failed_rows,
      currentStep: row.current_step,
      fileName: row.file_name,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}