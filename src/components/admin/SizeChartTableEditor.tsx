'use client'

import { Plus, Trash2 } from 'lucide-react'
import {
  SIZE_CHART_MAX_COLUMNS,
  SIZE_CHART_MAX_ROWS,
  type SizeChartTable,
} from '@/lib/catalog/size-chart-table'

type SizeChartTableEditorProps = {
  value: SizeChartTable
  onChange: (next: SizeChartTable) => void
  disabled?: boolean
}

/**
 * Spreadsheet-style editor: header row + body rows, add/remove columns & rows.
 */
export function SizeChartTableEditor({
  value,
  onChange,
  disabled = false,
}: SizeChartTableEditorProps) {
  const columnCount = value.columns.length

  const updateColumn = (index: number, text: string) => {
    const columns = value.columns.map((cell, i) => (i === index ? text : cell))
    onChange({ ...value, columns })
  }

  const updateCell = (rowIndex: number, colIndex: number, text: string) => {
    const rows = value.rows.map((row, i) =>
      i === rowIndex
        ? row.map((cell, j) => (j === colIndex ? text : cell))
        : row,
    )
    onChange({ ...value, rows })
  }

  const addColumn = () => {
    if (columnCount >= SIZE_CHART_MAX_COLUMNS) return
    onChange({
      columns: [...value.columns, `Column ${columnCount + 1}`],
      rows: value.rows.map((row) => [...row, '']),
    })
  }

  const removeColumn = (index: number) => {
    if (columnCount <= 1) return
    onChange({
      columns: value.columns.filter((_, i) => i !== index),
      rows: value.rows.map((row) => row.filter((_, i) => i !== index)),
    })
  }

  const addRow = () => {
    if (value.rows.length >= SIZE_CHART_MAX_ROWS) return
    onChange({
      ...value,
      rows: [...value.rows, Array.from({ length: columnCount }, () => '')],
    })
  }

  const removeRow = (index: number) => {
    onChange({
      ...value,
      rows: value.rows.filter((_, i) => i !== index),
    })
  }

  const inputClassName =
    'w-full min-w-[5.5rem] rounded-md border-0 bg-transparent px-2 py-1.5 text-[13px] text-ink outline-none transition placeholder:text-mute focus:bg-ink/[0.05]'

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-cloud">
        <table className="w-full min-w-[320px] border-collapse text-left">
          <thead>
            <tr className="border-b border-cloud bg-mist/60">
              {value.columns.map((column, index) => (
                <th
                  key={`h-${index}`}
                  className={`min-w-[7rem] p-1.5 ${
                    index > 0 ? 'border-l border-cloud' : ''
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <input
                      value={column}
                      disabled={disabled}
                      onChange={(e) => updateColumn(index, e.target.value)}
                      placeholder="Header"
                      className={`${inputClassName} font-semibold uppercase tracking-wide`}
                      aria-label={`Column ${index + 1} header`}
                    />
                    {columnCount > 1 ? (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => removeColumn(index)}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-mute transition hover:bg-white hover:text-ink disabled:opacity-50"
                        aria-label={`Remove column ${index + 1}`}
                        title="Remove column"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </th>
              ))}
              <th className="w-10 border-l border-cloud p-1.5" />
            </tr>
          </thead>
          <tbody>
            {value.rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columnCount + 1}
                  className="px-3 py-4 text-[13px] text-mute"
                >
                  No rows yet — add a row to start filling sizes.
                </td>
              </tr>
            ) : (
              value.rows.map((row, rowIndex) => (
                <tr
                  key={`r-${rowIndex}`}
                  className="border-b border-cloud last:border-0"
                >
                  {row.map((cell, colIndex) => (
                    <td
                      key={`c-${rowIndex}-${colIndex}`}
                      className={`p-1.5 ${
                        colIndex > 0 ? 'border-l border-cloud' : ''
                      }`}
                    >
                      <input
                        value={cell}
                        disabled={disabled}
                        onChange={(e) =>
                          updateCell(rowIndex, colIndex, e.target.value)
                        }
                        placeholder="—"
                        className={inputClassName}
                        aria-label={`Row ${rowIndex + 1}, column ${colIndex + 1}`}
                      />
                    </td>
                  ))}
                  <td className="border-l border-cloud p-1.5">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => removeRow(rowIndex)}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-mute transition hover:bg-mist hover:text-ink disabled:opacity-50"
                      aria-label={`Remove row ${rowIndex + 1}`}
                      title="Remove row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled || value.rows.length >= SIZE_CHART_MAX_ROWS}
          onClick={addRow}
          className="inline-flex items-center gap-1.5 rounded-full border border-cloud bg-white px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:border-navy/30 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add row
        </button>
        <button
          type="button"
          disabled={disabled || columnCount >= SIZE_CHART_MAX_COLUMNS}
          onClick={addColumn}
          className="inline-flex items-center gap-1.5 rounded-full border border-cloud bg-white px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:border-navy/30 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add column
        </button>
      </div>
    </div>
  )
}
