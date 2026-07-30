import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

import COS from 'cos-nodejs-sdk-v5'
import mime from 'mime-types'

const DIST_DIR = path.resolve('dist')

function loadEnvFile(filePath) {
  return fs
    .readFile(filePath, 'utf8')
    .then((content) => {
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line || line.startsWith('#')) continue

        const index = line.indexOf('=')
        if (index === -1) continue

        const key = line.slice(0, index).trim()
        let value = line.slice(index + 1).trim()

        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1)
        }

        if (!(key in process.env)) {
          process.env[key] = value
        }
      }
    })
    .catch((error) => {
      if (error.code !== 'ENOENT') throw error
    })
}

function requireEnv(name) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function normalizePrefix(prefix) {
  if (!prefix) return ''
  return prefix.replace(/^\/+|\/+$/g, '')
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/')
}

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)))
      continue
    }

    if (entry.isFile()) {
      files.push(fullPath)
    }
  }

  return files
}

function putObject(cos, params) {
  return new Promise((resolve, reject) => {
    cos.putObject(params, (error, data) => {
      if (error) {
        reject(error)
        return
      }
      resolve(data)
    })
  })
}

function getBucketObjects(cos, params) {
  return new Promise((resolve, reject) => {
    cos.getBucket(params, (error, data) => {
      if (error) {
        reject(error)
        return
      }
      resolve(data)
    })
  })
}

function deleteMultipleObject(cos, params) {
  return new Promise((resolve, reject) => {
    cos.deleteMultipleObject(params, (error, data) => {
      if (error) {
        reject(error)
        return
      }
      resolve(data)
    })
  })
}

async function listAllKeys(cos, { bucket, region, prefix }) {
  const keys = []
  let marker

  while (true) {
    const response = await getBucketObjects(cos, {
      Bucket: bucket,
      Region: region,
      Prefix: prefix,
      Marker: marker,
      MaxKeys: 1000,
    })

    const contents = response.Contents || []
    for (const item of contents) {
      if (item.Key) {
        keys.push(item.Key)
      }
    }

    if (response.IsTruncated !== 'true') {
      break
    }

    marker = response.NextMarker
  }

  return keys
}

async function clearTarget(cos, { bucket, region, prefix }) {
  const targetPrefix = prefix ? `${prefix}/` : ''
  const keys = await listAllKeys(cos, {
    bucket,
    region,
    prefix: targetPrefix,
  })

  if (keys.length === 0) {
    console.log('No existing objects to delete')
    return
  }

  console.log(`Deleting ${keys.length} existing objects`)

  for (let index = 0; index < keys.length; index += 1000) {
    const chunk = keys.slice(index, index + 1000)
    await deleteMultipleObject(cos, {
      Bucket: bucket,
      Region: region,
      Objects: chunk.map((key) => ({ Key: key })),
      Quiet: true,
    })
    console.log(`Deleted ${Math.min(index + chunk.length, keys.length)}/${keys.length}`)
  }
}

async function main() {
  await loadEnvFile('.env.cos')

  const secretId = requireEnv('COS_SECRET_ID')
  const secretKey = requireEnv('COS_SECRET_KEY')
  const bucket = requireEnv('COS_BUCKET')
  const region = requireEnv('COS_REGION')
  const prefix = normalizePrefix(process.env.COS_PREFIX || '')

  const cos = new COS({
    SecretId: secretId,
    SecretKey: secretKey,
    Protocol: 'https:',
  })

  const files = await walk(DIST_DIR)
  console.log(`Deploying ${files.length} files to ${bucket} (${region})`)
  if (prefix) {
    console.log(`Using prefix: ${prefix}/`)
  }

  await clearTarget(cos, { bucket, region, prefix })

  let completed = 0
  const concurrency = Number.parseInt(process.env.COS_UPLOAD_CONCURRENCY || '6', 10)
  const queue = [...files]

  async function worker() {
    while (queue.length > 0) {
      const filePath = queue.shift()
      if (!filePath) return

      const relativePath = toPosix(path.relative(DIST_DIR, filePath))
      const key = prefix ? `${prefix}/${relativePath}` : relativePath
      const contentType = mime.lookup(filePath) || 'application/octet-stream'

      await putObject(cos, {
        Bucket: bucket,
        Region: region,
        Key: key,
        Body: await fs.readFile(filePath),
        ContentType: contentType,
      })

      completed += 1
      console.log(`[${completed}/${files.length}] ${key}`)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(Math.max(concurrency, 1), files.length) }, () => worker()),
  )

  console.log('Deploy complete')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
