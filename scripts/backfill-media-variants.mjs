#!/usr/bin/env node
/**
 * Generate missing ….w{N}.webp siblings for masters already in MinIO.
 * Run from repo root: node --env-file=.env --env-file=.env.local scripts/backfill-media-variants.mjs
 *
 * Safe to re-run: skips keys that already exist.
 */
import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const WIDTHS = [64, 96, 128, 256, 384, 640, 828, 1200, 1600]
const VARIANT_RE = /\.w\d+\.webp$/i

function loadEnvFiles() {
  for (const name of ['.env', '.env.local']) {
    const path = resolve(process.cwd(), name)
    if (!existsSync(path)) continue
    for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue
      const eq = trimmed.indexOf('=')
      const key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (!(key in process.env) || process.env[key] === '') {
        process.env[key] = value
      }
    }
  }
}

loadEnvFiles()

function required(name) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} is not configured`)
  return value
}

const bucket =
  process.env.MINIO_BUCKET_IMAGES?.trim() ||
  process.argv.find((a) => a.startsWith('--bucket='))?.slice(9) ||
  'product-images'

const client = new S3Client({
  region: process.env.MEDIA_S3_REGION?.trim() || 'us-east-1',
  endpoint: required('MEDIA_S3_ENDPOINT'),
  forcePathStyle: process.env.MEDIA_S3_FORCE_PATH_STYLE !== 'false',
  credentials: {
    accessKeyId: required('MEDIA_S3_ACCESS_KEY'),
    secretAccessKey: required('MEDIA_S3_SECRET_KEY'),
  },
})

function variantKey(masterKey, width) {
  const lastDot = masterKey.lastIndexOf('.')
  if (lastDot <= 0) return `${masterKey}.w${width}.webp`
  return `${masterKey.slice(0, lastDot)}.w${width}.webp`
}

function isMasterImage(key) {
  if (VARIANT_RE.test(key)) return false
  return /\.(webp|jpe?g|png|avif)$/i.test(key)
}

async function listKeys(bucketName) {
  const keys = []
  let token
  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucketName,
        ContinuationToken: token,
        MaxKeys: 1000,
      }),
    )
    for (const obj of res.Contents ?? []) {
      if (obj.Key && !obj.Key.endsWith('/')) keys.push(obj.Key)
    }
    token = res.IsTruncated ? res.NextContinuationToken : undefined
  } while (token)
  return keys
}

async function exists(bucketName, key) {
  try {
    await client.send(
      new HeadObjectCommand({ Bucket: bucketName, Key: key }),
    )
    return true
  } catch {
    return false
  }
}

async function download(bucketName, key) {
  const res = await client.send(
    new GetObjectCommand({ Bucket: bucketName, Key: key }),
  )
  if (!res.Body) throw new Error(`Empty body for ${key}`)
  return Buffer.from(await res.Body.transformToByteArray())
}

async function resize(bytes, width) {
  const buffer = await sharp(bytes, { failOn: 'none' })
    .rotate()
    .resize({
      width,
      height: width,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 72, effort: 4, smartSubsample: true })
    .toBuffer()
  return buffer
}

async function upload(bucketName, key, body) {
  await client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: body,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  )
}

const concurrency = Number(process.env.BACKFILL_CONCURRENCY || 3)
const limit = Number(process.env.BACKFILL_LIMIT || 0)

console.log(`Listing ${bucket}…`)
const allKeys = await listKeys(bucket)
const keySet = new Set(allKeys)
const masters = allKeys.filter(isMasterImage)
const todo = limit > 0 ? masters.slice(0, limit) : masters
console.log(
  `Found ${masters.length} masters (${allKeys.length} objects). Processing ${todo.length}…`,
)

let done = 0
let uploaded = 0
let skipped = 0
let failed = 0

async function processMaster(masterKey) {
  const missingWidths = WIDTHS.filter((w) => !keySet.has(variantKey(masterKey, w)))
  if (missingWidths.length === 0) {
    skipped += 1
    return
  }

  let bytes
  try {
    bytes = await download(bucket, masterKey)
  } catch (error) {
    failed += 1
    console.error(`download failed ${masterKey}:`, error.message || error)
    return
  }

  for (const width of missingWidths) {
    const key = variantKey(masterKey, width)
    try {
      // Race-safe re-check
      if (await exists(bucket, key)) {
        keySet.add(key)
        continue
      }
      const body = await resize(bytes, width)
      await upload(bucket, key, body)
      keySet.add(key)
      uploaded += 1
    } catch (error) {
      failed += 1
      console.error(`variant failed ${key}:`, error.message || error)
    }
  }
}

let index = 0
async function worker() {
  while (index < todo.length) {
    const current = todo[index]
    index += 1
    await processMaster(current)
    done += 1
    if (done % 25 === 0 || done === todo.length) {
      console.log(
        `progress ${done}/${todo.length} uploaded=${uploaded} skipped=${skipped} failed=${failed}`,
      )
    }
  }
}

await Promise.all(
  Array.from({ length: Math.min(concurrency, todo.length) }, () => worker()),
)

console.log(
  `Done. uploaded=${uploaded} already-complete=${skipped} failed=${failed}`,
)
