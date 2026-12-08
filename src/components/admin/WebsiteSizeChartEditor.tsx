'use client'

import { useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react'
import { AdminActionButton } from '@/components/admin/AdminActionButton'
import { useUnsavedChanges } from '@/components/admin/unsaved-changes'
import { FormError, FormSuccess } from '@/components/admin/ui'
import { prepareMediaFileForUpload } from '@/lib/catalog/compress-image-client'
import { saveSiteContent, uploadSiteMedia } from '@/lib/website/actions'
import { resolveSiteMediaUrl } from '@/lib/website/media-url'
import type { SiteContent } from '@/lib/website/types'

export function WebsiteSizeChartEditor({
  initial,
}: {
  initial: SiteContent
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [content, setContent] = useState(initial)
  const [savedSnapshot, setSavedSnapshot] = useState(
    () => initial.sizeChartImage,
  )
  const [pending, startTransition] = useTransition()
  const [uploading, startUpload] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const isDirty = content.sizeChartImage !== savedSnapshot
  const previewUrl = content.sizeChartImage
    ? resolveSiteMediaUrl(content.sizeChartImage, '')
    : ''

  const performSave = async (): Promise<boolean> => {
    setError(null)
    setSuccess(null)
    const result = await saveSiteContent(content)
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setSavedSnapshot(content.sizeChartImage)
    setSuccess('Global size chart saved.')
    return true
  }

  useUnsavedChanges(isDirty, performSave)

  const save = () => {
    startTransition(async () => {
      await performSave()
    })
  }

  const onPick = (file: File | undefined) => {
    if (!file) return
    setError(null)
    startUpload(async () => {
      try {
        const prepared = await prepareMediaFileForUpload(file)
        const formData = new FormData()
        formData.set('file', prepared.file)
        const result = await uploadSiteMedia('site', formData)
        if (!result.ok) {
          setError(result.error)
          return
        }
        setContent((prev) => ({
          ...prev,
          sizeChartImage: result.data!.path,
        }))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed.')
      }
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
          Upload one image used on every product by default. Products can still
          use their own chart image instead.
        </p>
      </div>

      <div className="space-y-2">
        <FormError message={error} />
        <FormSuccess message={success} />
      </div>

      <div className="rounded-2xl border border-cloud bg-white p-4 md:p-5">
        <div className="group/media relative overflow-hidden rounded-xl border border-cloud bg-mist/40">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Global size chart"
              className="mx-auto max-h-[28rem] w-full object-contain"
            />
          ) : (
            <div className="flex min-h-48 items-center justify-center px-4 py-10 text-[13px] text-mute">
              No size chart image yet
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center gap-2 p-3 opacity-0 transition-opacity duration-200 group-hover/media:pointer-events-auto group-hover/media:opacity-100 group-focus-within/media:pointer-events-auto group-focus-within/media:opacity-100">
            <button
              type="button"
              disabled={uploading || pending}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-ink shadow-soft transition hover:bg-white disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              {uploading
                ? 'Uploading…'
                : content.sizeChartImage
                  ? 'Replace'
                  : 'Upload'}
            </button>
            {content.sizeChartImage ? (
              <button
                type="button"
                disabled={uploading || pending}
                onClick={() =>
                  setContent((prev) => ({ ...prev, sizeChartImage: '' }))
                }
                className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[12px] font-semibold text-ink shadow-soft transition hover:bg-white disabled:opacity-60"
                aria-label="Remove size chart image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            onPick(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
