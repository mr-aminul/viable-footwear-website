'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { softFieldClassName } from '@/components/admin/ui'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** Parse `YYYY-MM-DDTHH:mm` (datetime-local shape). */
function parseLocal(value: string): Date | null {
  if (!value) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!m) return null
  const d = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4]),
    Number(m[5]),
  )
  return Number.isNaN(d.getTime()) ? null : d
}

function toLocalValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function formatDisplay(value: string): string {
  const d = parseLocal(value)
  if (!d) return 'Pick date & time'
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

function buildMonthGrid(year: number, month: number) {
  const first = new Date(year, month, 1)
  const startPad = first.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: Array<{ date: Date; inMonth: boolean }> = []

  for (let i = 0; i < startPad; i++) {
    const d = new Date(year, month, -startPad + i + 1)
    cells.push({ date: d, inMonth: false })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: new Date(year, month, day), inMonth: true })
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]!.date
    cells.push({
      date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1),
      inMonth: false,
    })
  }
  return cells
}

export function AdminDateTimePicker({
  value,
  onChange,
  disabled,
  placeholder = 'Pick date & time',
  allowClear = true,
}: {
  value: string
  onChange: (next: string) => void
  disabled?: boolean
  placeholder?: string
  allowClear?: boolean
}) {
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const selected = useMemo(() => parseLocal(value), [value])
  const today = useMemo(() => new Date(), [])

  const initialMonth = selected ?? today
  const [viewYear, setViewYear] = useState(initialMonth.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialMonth.getMonth())
  const [hour, setHour] = useState(() =>
    selected ? pad(selected.getHours()) : '12',
  )
  const [minute, setMinute] = useState(() =>
    selected ? pad(selected.getMinutes()) : '00',
  )

  useEffect(() => {
    if (!open) return
    const base = selected ?? new Date()
    setViewYear(base.getFullYear())
    setViewMonth(base.getMonth())
    setHour(pad(base.getHours()))
    setMinute(pad(base.getMinutes()))
  }, [open, selected])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const cells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  )

  const applyDate = (date: Date) => {
    const h = Math.min(23, Math.max(0, Number(hour) || 0))
    const m = Math.min(59, Math.max(0, Number(minute) || 0))
    const next = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      h,
      m,
    )
    onChange(toLocalValue(next))
  }

  const applyTime = (nextHour: string, nextMinute: string) => {
    setHour(nextHour)
    setMinute(nextMinute)
    const base = selected ?? new Date()
    const h = Math.min(23, Math.max(0, Number(nextHour) || 0))
    const m = Math.min(59, Math.max(0, Number(nextMinute) || 0))
    onChange(
      toLocalValue(
        new Date(
          base.getFullYear(),
          base.getMonth(),
          base.getDate(),
          h,
          m,
        ),
      ),
    )
  }

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={`${softFieldClassName} flex w-full items-center gap-2 text-left disabled:opacity-50`}
      >
        <CalendarDays
          size={16}
          strokeWidth={2}
          className="shrink-0 text-mute"
          aria-hidden
        />
        <span className={value ? 'text-ink' : 'text-mute'}>
          {value ? formatDisplay(value) : placeholder}
        </span>
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Choose date and time"
          className="absolute top-[calc(100%+0.5rem)] left-0 z-40 w-[min(100vw-2rem,18.5rem)] rounded-2xl border border-cloud bg-white p-3 shadow-lift"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-ink transition hover:bg-ink/[0.06]"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} strokeWidth={2} />
            </button>
            <p className="text-[13px] font-semibold text-ink">
              {monthLabel(viewYear, viewMonth)}
            </p>
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-ink transition hover:bg-ink/[0.06]"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={16} strokeWidth={2} />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-0.5">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-mute"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map(({ date, inMonth }) => {
              const isSelected = selected ? sameDay(date, selected) : false
              const isToday = sameDay(date, today)
              return (
                <button
                  key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${inMonth ? 'm' : 'x'}`}
                  type="button"
                  disabled={!inMonth}
                  onClick={() => applyDate(date)}
                  className={[
                    'h-9 rounded-xl text-[13px] font-medium transition',
                    !inMonth && 'invisible',
                    isSelected && 'bg-navy text-white',
                    !isSelected &&
                      inMonth &&
                      'text-ink hover:bg-ink/[0.06]',
                    !isSelected && isToday && 'ring-1 ring-navy/30',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {date.getDate()}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-cloud pt-3">
            <label className="flex flex-1 items-center gap-1.5 text-[12px] text-mute">
              <span className="sr-only">Hour</span>
              <input
                className="w-full rounded-xl border-0 bg-ink/[0.045] px-2.5 py-2 text-center text-[13px] font-semibold text-ink outline-none focus:bg-ink/[0.07]"
                value={hour}
                inputMode="numeric"
                maxLength={2}
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, '').slice(0, 2)
                  applyTime(next, minute)
                }}
                onBlur={() => setHour(pad(Math.min(23, Number(hour) || 0)))}
                aria-label="Hour"
              />
              <span aria-hidden>:</span>
              <span className="sr-only">Minute</span>
              <input
                className="w-full rounded-xl border-0 bg-ink/[0.045] px-2.5 py-2 text-center text-[13px] font-semibold text-ink outline-none focus:bg-ink/[0.07]"
                value={minute}
                inputMode="numeric"
                maxLength={2}
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, '').slice(0, 2)
                  applyTime(hour, next)
                }}
                onBlur={() => setMinute(pad(Math.min(59, Number(minute) || 0)))}
                aria-label="Minute"
              />
            </label>
            <div className="flex shrink-0 gap-1">
              {allowClear && value ? (
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-mute transition hover:bg-ink/[0.06] hover:text-ink"
                  onClick={() => {
                    onChange('')
                    setOpen(false)
                  }}
                  aria-label="Clear date"
                >
                  <X size={15} strokeWidth={2} />
                </button>
              ) : null}
              <button
                type="button"
                className="rounded-full bg-navy px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-navy-deep"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
