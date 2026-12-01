import { CsvRecord } from './csv-parser.service.js';

export type CsvRowMapper<TRow> = (
  records: CsvRecord,
  rowNumber: number,
) => TRow;

export function mapCsvRow<TRow>(
  records: CsvRecord[],
  mapper: CsvRowMapper<TRow>,
): TRow[] {
  return records.map((record, index) => {
    return mapper(record, index + 2);
  });
}
