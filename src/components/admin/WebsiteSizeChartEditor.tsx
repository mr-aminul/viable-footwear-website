'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AdminActionButton } from '@/components/admin/AdminActionButton'
import { SizeChartTableEditor } from '@/components/admin/SizeChartTableEditor'
import { useUnsavedChanges } from '@/components/admin/unsaved-changes'
import { FormError, FormSuccess } from '@/components/admin/ui'
import { SizeChartTableView } from '@/components/SizeChartTableView'
import {
  cloneSizeChartTable,
  type SizeChartTable,
} from '@/lib/catalog/size-chart-table'
import { saveSiteContent } from '@/lib/website/actions'
import type { SiteContent } from '@/lib/website/types'

export function WebsiteSizeChartEditor({
  initial,
}: {
  initial: SiteContent
}) {
  const [content, setContent] = useState(initial)
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(initial.sizeChart),
  )
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const isDirty = JSON.stringify(content.sizeChart) !== savedSnapshot

  const setSizeChart = (sizeChart: SizeChartTable) => {
    setContent((prev) => ({ ...prev, sizeChart }))
  }

  const performSave = async (): Promise<boolean> => {
    setError(null)
    setSuccess(null)
    const result = await saveSiteContent(content)
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setSavedSnapshot(JSON.stringify(content.sizeChart))
    setSuccess('Global size chart saved.')
    return true
  }

  useUnsavedChanges(isDirty, performSave)

  const save = () => {
    startTransition(async () => {
      await performSave()
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/website"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-mute transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Website
        </Link>
        <AdminActionButton type="button" disabled={pending} onClick={save}>
          {pending ? 'Saving…' : 'Save size chart'}
        </AdminActionButton>
      </div>

      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
          Global size chart
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] text-mute">
          This table shows on every product by default. A product can override it
          with its own chart. Edit headers, add columns/rows, then save.
        </p>
      </div>

      <div className="space-y-2">
        <FormError message={error} />
        <FormSuccess message={success} />
      </div>

      <div className="rounded-2xl border border-cloud bg-white p-4 md:p-5">
        <SizeChartTableEditor
          value={content.sizeChart}
          onChange={(next) => setSizeChart(cloneSizeChartTable(next))}
          disabled={pending}
        />
      </div>

      <div className="rounded-2xl border border-cloud bg-mist/40 p-4 md:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-mute">
          Customer preview
        </p>
        <div className="mt-3">
          <SizeChartTableView table={content.sizeChart} />
        </div>
      </div>
    </div>
  )
}
