import { SIZE_CHART_ROWS } from '@/lib/catalog/size-chart'

/** Editable size chart: one header row (`columns`) + body `rows`. */
export type SizeChartTable = {
  columns: string[]
  rows: string[][]
}

export const SIZE_CHART_MAX_COLUMNS = 12
export const SIZE_CHART_MAX_ROWS = 80

/** Default global chart (matches the previous hard-coded EU / mm table). */
export const DEFAULT_SIZE_CHART_TABLE: SizeChartTable = {
  columns: ['Size', 'From (mm)', 'Until (mm)'],
  rows: SIZE_CHART_ROWS.map((row) => [
    String(row.eu),
    String(row.lengthFromMm),
    String(row.lengthUntilMm),
  ]),
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function padRow(cells: string[], columnCount: number): string[] {
  const next = cells.slice(0, columnCount)
  while (next.length < columnCount) next.push('')
  return next
}

/**
 * Coerce unknown JSON into a usable size chart table.
 * Falls back to the default chart when the payload is empty/invalid.
 */
export function normalizeSizeChartTable(
  raw: unknown,
  fallback: SizeChartTable = DEFAULT_SIZE_CHART_TABLE,
): SizeChartTable {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return cloneSizeChartTable(fallback)
  }

  const record = raw as Record<string, unknown>
  const rawColumns = Array.isArray(record.columns) ? record.columns : null
  const rawRows = Array.isArray(record.rows) ? record.rows : null
  if (!rawColumns || rawColumns.length === 0) {
    return cloneSizeChartTable(fallback)
  }

  const columns = rawColumns
    .slice(0, SIZE_CHART_MAX_COLUMNS)
    .map((cell) => asString(cell).trim() || ' ')
  if (columns.length === 0) return cloneSizeChartTable(fallback)

  const rows = (rawRows ?? [])
    .slice(0, SIZE_CHART_MAX_ROWS)
    .filter((row) => Array.isArray(row))
    .map((row) =>
      padRow(
        (row as unknown[]).map((cell) => asString(cell)),
        columns.length,
      ),
    )

  return { columns, rows }
}

export function cloneSizeChartTable(table: SizeChartTable): SizeChartTable {
  return {
    columns: [...table.columns],
    rows: table.rows.map((row) => [...row]),
  }
}

/** True when a product should use the global chart instead. */
export function isEmptySizeChartTable(
  table: SizeChartTable | null | undefined,
): boolean {
  if (!table) return true
  if (!table.columns?.length) return true
  return false
}

export function createBlankSizeChartTable(
  columnCount = 3,
): SizeChartTable {
  const count = Math.min(
    SIZE_CHART_MAX_COLUMNS,
    Math.max(1, Math.floor(columnCount)),
  )
  return {
    columns: Array.from({ length: count }, (_, i) =>
      i === 0 ? 'Size' : `Column ${i + 1}`,
    ),
    rows: [Array.from({ length: count }, () => '')],
  }
}
