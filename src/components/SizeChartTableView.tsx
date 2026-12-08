import type { SizeChartTable } from '@/lib/catalog/size-chart-table'

type SizeChartTableViewProps = {
  table: SizeChartTable
  /** Compact styling for drawer / admin preview. */
  compact?: boolean
  className?: string
}

/**
 * Read-only HTML table for storefront size charts.
 */
export function SizeChartTableView({
  table,
  compact = false,
  className,
}: SizeChartTableViewProps) {
  const cellPad = compact ? 'px-4 py-2.5' : 'px-5 py-3.5'
  const headPad = compact ? 'px-4 py-2.5' : 'px-5 py-3.5'

  return (
    <div
      className={[
        'overflow-x-auto rounded-xl border border-cloud bg-white',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <table className="w-full min-w-[280px] border-collapse text-left text-[13px] md:text-[14px]">
        <thead>
          <tr className="border-b border-cloud bg-mist/60 text-[11px] uppercase tracking-wider text-mute">
            {table.columns.map((column, index) => (
              <th
                key={`h-${index}`}
                className={`${headPad} font-semibold ${
                  index > 0 ? 'border-l border-cloud' : ''
                }`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.length === 0 ? (
            <tr>
              <td
                colSpan={Math.max(table.columns.length, 1)}
                className={`${cellPad} text-mute`}
              >
                No sizes listed yet.
              </td>
            </tr>
          ) : (
            table.rows.map((row, rowIndex) => (
              <tr
                key={`r-${rowIndex}`}
                className="border-b border-cloud last:border-0"
              >
                {row.map((cell, cellIndex) => (
                  <td
                    key={`c-${rowIndex}-${cellIndex}`}
                    className={`${cellPad} ${
                      cellIndex === 0
                        ? 'font-semibold text-ink'
                        : 'tabular-nums text-ink'
                    } ${cellIndex > 0 ? 'border-l border-cloud' : ''}`}
                  >
                    {cell || '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
