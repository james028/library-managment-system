import { BadRequestException, Injectable } from '@nestjs/common';
import { parse } from 'csv-parse';
import { Readable } from 'stream';

export type CsvRecord = Record<string, string>;

export interface ParseCsvOptions {
  delimiter?: string;
  skipEmptyLines?: boolean;
  trim?: boolean;
}

export interface CsvRecordStream {
  [key: string]: string;
}

export interface ParseCsvOptionsStream {
  skipEmptyLines?: boolean;
  trim?: boolean;
  delimiter?: string;
}

@Injectable()
export class CsvParserService {
  async parseCsv(content: string): Promise<CsvRecord[]> {
    return new Promise((resolve, reject) => {
      parse(
        content,
        {
          columns: true,
          skip_empty_lines: true,
          trim: true,
        },
        (error, records: CsvRecord[]) => {
          if (error) {
            reject(new BadRequestException('Invalid CSV file'));
            return;
          }
          resolve(records);
        },
      );
    });
  }

  parseCsvStream(
    input: Readable,
    options: ParseCsvOptionsStream = {},
  ): AsyncIterable<CsvRecordStream> {
    const parser = parse({
      columns: true,
      skip_empty_lines: options.skipEmptyLines ?? true,
      trim: options.trim ?? true,
      delimiter: options.delimiter ?? ',',
    });

    input.on('error', (error) => parser.destroy(error));

    return input.pipe(parser);
  }
}
