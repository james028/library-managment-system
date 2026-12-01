import { Injectable } from '@nestjs/common';
import { BookCsvRow } from './interfaces/import-jobs.dto.js';

export interface ValidationResult {
  isValid: boolean;
  errors: {
    field: string | null;
    message: string;
  }[];
}

@Injectable()
export class BookValidationService {
  validateRow(row: BookCsvRow): ValidationResult {
    const errors: ValidationResult['errors'] = [];

    if (!row.title.trim()) {
      errors.push({
        field: 'title',
        message: 'Title is required',
      });
    }

    if (!row.author.trim()) {
      errors.push({
        field: 'author',
        message: 'Author is required',
      });
    }

    if (!this.isValidIsbn(row.isbn)) {
      errors.push({
        field: 'isbn',
        message: 'ISBN must be a valid 13-digit number',
      });
    }

    if (!this.isValidYear(row.publishedYear)) {
      errors.push({
        field: 'published_year',
        message: 'Published year must be a valid year',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  private isValidIsbn(value: string): boolean {
    return /^\d{13}$/.test(value.trim());
  }

  private isValidYear(value: string): boolean {
    const year = Number(value);
    const currentYear = new Date().getFullYear();

    return Number.isInteger(year) && year >= 1500 && year <= currentYear;
  }

  // private isValidCopies(value: string): boolean {
  //   const copies = Number(value);
  //
  //   return Number.isInteger(copies) && copies > 0;
  // }
}
