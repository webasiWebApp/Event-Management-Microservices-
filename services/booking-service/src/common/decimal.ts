import { ColumnOptions } from 'typeorm';

/** Money column: Postgres returns decimals as strings, the API wants numbers. */
export const DECIMAL: ColumnOptions = { type: 'decimal', precision: 12, scale: 2, transformer: { to: (v: number) => v, from: (v: string) => Number(v) } };
