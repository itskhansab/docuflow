import { chromium } from 'playwright-core'
import { PDFDocument } from '@cantoo/pdf-lib'
import JSZip from 'jszip'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const BASE = 'http://localhost:4173'
const SAMPLES = '/tmp/opencode/docuflow-test/samples'
const DOWNLOADS = '/tmp/opencode/docuflow-test/downloads'
const results = []
const pageErrors = []
const consoleErrors = []

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } })
const page = await context.newPage()
page.on('pageerror', (error) => pageErrors.push(error.message))
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})

function sample(name) {
  return path.join(SAMPLES, name)
}

async function test(name, fn) {
  try {
    const detail = await fn()
    results.push({ name, ok: true, detail: detail ?? '' })
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  } catch (error) {
    results.push({ name, ok: false, error: String(error?.message ?? error) })
    console.log(`FAIL  ${name} — ${error?.message ?? error}`)
  }
}

async function openTool(slug) {
  await page.goto(`${BASE}/tools/${slug}`, { waitUntil: 'domcontentloaded' })
  await page.locator('.tool-panel').waitFor({ timeout: 30000 })
}

async function setFiles(files) {
  const input = page.locator('input[type=file]').first()
  await input.waitFor({ timeout: 15000 })
  await input.setInputFiles(files)
}

async function processAndWait(timeout = 90000) {
  await page.getByRole('button', { name: 'Process file' }).first().click()
  await page.getByText(/Your file is ready|files are ready/).first().waitFor({ timeout })
}

async function saveDownload(buttonName = 'Download') {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.getByRole('button', { name: buttonName, exact: true }).last().click(),
  ])
  const target = path.join(DOWNLOADS, `${Date.now()}-${download.suggestedFilename().replace(/[^a-zA-Z0-9._-]/g, '-')}`)
  await download.saveAs(target)
  return target
}

function identify(file) {
  return execFileSync('identify', ['-format', '%m %wx%h', file], { encoding: 'utf8' }).trim()
}

async function pdfPages(file) {
  const document = await PDFDocument.load(fs.readFileSync(file))
  return document.getPageCount()
}

async function zipEntries(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file))
  return Object.keys(zip.files).filter((name) => !zip.files[name].dir)
}

// --- Homepage / shell -------------------------------------------------------
await test('Homepage renders hero, 31 tools and search', async () => {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { level: 1 }).waitFor()
  const heading = await page.getByRole('heading', { level: 1 }).innerText()
  if (!heading.includes('Every Document Tool.') || !heading.includes('One Free Platform.')) {
    throw new Error(`unexpected hero: ${heading}`)
  }
  const slugs = await page.evaluate(() =>
    Array.from(new Set(Array.from(document.querySelectorAll('a[href^="/tools/"]')).map((a) => a.getAttribute('href')))),
  )
  if (slugs.length < 31) throw new Error(`only ${slugs.length} unique tool links`)
  const search = page.getByLabel('Search all tools')
  await search.fill('compress pdf')
  await search.press('Enter')
  await page.waitForURL(/\/tools\/compress-pdf/, { timeout: 10000 })
  return `${slugs.length} tool links, search navigated`
})

await test('No raw translation keys in UI', async () => {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(400)
  const body = await page.locator('body').innerText()
  const raw = body.match(/\b(?:common|toolUi|home|toolPage)\.[A-Za-z][A-Za-z0-9]*/g) ?? []
  if (raw.length) throw new Error(`untranslated keys: ${[...new Set(raw)].join(', ')}`)
  return 'all visible strings translated'
})

await test('RTL + language switching (Urdu / Arabic)', async () => {
  for (const code of ['ur', 'ar']) {
    await page.evaluate((lang) => localStorage.setItem('docuflow-language', lang), code)
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.documentElement.dir === 'rtl', null, { timeout: 10000 })
    const dir = await page.evaluate(() => document.documentElement.dir)
    if (dir !== 'rtl') throw new Error(`${code} did not switch to RTL`)
  }
  await page.evaluate(() => localStorage.setItem('docuflow-language', 'en'))
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  return 'ur and ar render RTL; en restored'
})

await test('Command palette keyboard navigation', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.locator('#main').waitFor()
  await page.waitForTimeout(400)
  await page.keyboard.press('Control+k')
  await page.getByRole('dialog', { name: 'Search tools' }).waitFor()
  await page.keyboard.type('qr code')
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/tools\/qr-code-generator/, { timeout: 10000 })
  return 'Ctrl+K → type → Enter opened the tool'
})

await test('Information pages and 404', async () => {
  for (const route of ['/privacy', '/security', '/about', '/faq', '/terms', '/this-page-does-not-exist']) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 15000 })
    const heading = await page.getByRole('heading', { level: 1 }).innerText()
    if (!heading.trim()) throw new Error(`${route} has no heading`)
  }
  return '6 routes rendered'
})

await test('Dark theme toggle', async () => {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitem', { name: 'Dark' }).click()
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitem', { name: 'Light' }).click()
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
  return 'light/dark applied'
})

await test('PWA manifest and service worker', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = await page.evaluate(async (href) => {
    const response = await fetch(href)
    return response.json()
  }, manifestHref)
  const sw = await page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations()
    return registrations.length
  })
  if (!manifest.icons?.length || sw < 1) throw new Error(`icons=${manifest.icons?.length} sw=${sw}`)
  return `${manifest.name}, ${manifest.icons.length} icons, ${sw} SW`
})

await test('Offline PWA navigation', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.reload({ waitUntil: 'networkidle' })
  await context.setOffline(true)
  try {
    await page.goto(`${BASE}/tools/word-counter`, { waitUntil: 'domcontentloaded' })
    await page.locator('.tool-panel').waitFor({ timeout: 25000 })
  } finally {
    await context.setOffline(false)
  }
  return 'cached app shell and tool chunk opened offline'
})

// --- PDF tools --------------------------------------------------------------
await test('Merge PDF', async () => {
  await openTool('merge-pdf')
  await setFiles([sample('sample-a.pdf'), sample('sample-b.pdf')])
  await processAndWait()
  const file = await saveDownload()
  const pages = await pdfPages(file)
  if (pages !== 5) throw new Error(`expected 5 pages, got ${pages}`)
  return `merged ${pages} pages`
})

await test('Split PDF', async () => {
  await openTool('split-pdf')
  await setFiles(sample('sample-a.pdf'))
  await page.getByRole('button', { name: 'Every page separately' }).click().catch(() => {})
  await processAndWait()
  const file = await saveDownload()
  const entries = await zipEntries(file)
  if (entries.length !== 3) throw new Error(`expected 3 PDFs, got ${entries.length}`)
  return `${entries.length} split PDFs in ZIP`
})

await test('Compress PDF', async () => {
  await openTool('compress-pdf')
  await setFiles(sample('sample-a.pdf'))
  await processAndWait()
  const file = await saveDownload()
  const pages = await pdfPages(file)
  if (pages !== 3) throw new Error(`expected 3 pages, got ${pages}`)
  return `compressed PDF has ${pages} pages`
})

await test('Rotate PDF', async () => {
  await openTool('rotate-pdf')
  await setFiles(sample('sample-a.pdf'))
  await page.getByRole('button', { name: '90°' }).waitFor()
  await processAndWait()
  const file = await saveDownload()
  if ((await pdfPages(file)) !== 3) throw new Error('page count changed')
  return `rotated ${await pdfPages(file)} pages`
})

await test('Delete PDF Pages', async () => {
  await openTool('delete-pdf-pages')
  await setFiles(sample('sample-a.pdf'))
  await page.getByRole('button', { name: 'Page 3' }).waitFor()
  await page.getByRole('button', { name: 'Page 3' }).click()
  await processAndWait()
  const file = await saveDownload()
  const pages = await pdfPages(file)
  if (pages !== 2) throw new Error(`expected 2 pages, got ${pages}`)
  return `deleted page left ${pages}`
})

await test('Extract PDF Pages', async () => {
  await openTool('extract-pdf-pages')
  await setFiles(sample('sample-a.pdf'))
  await page.getByRole('button', { name: 'Page 2' }).waitFor()
  await page.getByRole('button', { name: 'Page 2' }).click()
  await processAndWait()
  const file = await saveDownload()
  const pages = await pdfPages(file)
  if (pages !== 1) throw new Error(`expected 1 page, got ${pages}`)
  return `extracted ${pages} page`
})

let protectedPdf = ''
await test('Protect PDF (AES-256)', async () => {
  await openTool('protect-pdf')
  await setFiles(sample('sample-a.pdf'))
  await page.locator('#protect-password').fill('DocuFlow2026')
  await page.locator('#protect-confirm').fill('DocuFlow2026')
  await processAndWait()
  protectedPdf = await saveDownload()
  const encrypted = await PDFDocument.load(fs.readFileSync(protectedPdf), { ignoreEncryption: true })
  if (!encrypted.isEncrypted) throw new Error('output is not encrypted')
  return 'encrypted PDF created'
})

await test('Unlock PDF with password', async () => {
  await openTool('unlock-pdf')
  await setFiles(protectedPdf)
  await page.locator('#unlock-password').fill('DocuFlow2026')
  await page.locator('input[type=checkbox]').first().check()
  await processAndWait()
  const file = await saveDownload()
  const unlocked = await PDFDocument.load(fs.readFileSync(file))
  if (unlocked.getPageCount() !== 3) throw new Error('unlocked PDF has wrong page count')
  return `unlocked ${unlocked.getPageCount()} pages`
})

await test('PDF to Word', async () => {
  await openTool('pdf-to-word')
  await setFiles(sample('sample-a.pdf'))
  await processAndWait()
  const file = await saveDownload()
  const zip = await JSZip.loadAsync(fs.readFileSync(file))
  if (!zip.files['word/document.xml']) throw new Error('not a valid DOCX')
  const xml = await zip.files['word/document.xml'].async('string')
  if (!xml.includes('DocuFlow sample text')) throw new Error('extracted text missing')
  return 'DOCX contains extracted text'
})

await test('PDF to Images', async () => {
  await openTool('pdf-to-images')
  await setFiles(sample('sample-a.pdf'))
  await processAndWait()
  const file = await saveDownload('Download ZIP')
  const entries = await zipEntries(file)
  if (entries.length !== 3 || !entries.every((name) => name.endsWith('.png'))) {
    throw new Error(`unexpected entries: ${entries.join(', ')}`)
  }
  return `${entries.length} PNG pages`
})

await test('Images to PDF', async () => {
  await openTool('images-to-pdf')
  await setFiles([sample('photo.png'), sample('photo.jpg')])
  await processAndWait()
  const file = await saveDownload()
  const pages = await pdfPages(file)
  if (pages !== 2) throw new Error(`expected 2 pages, got ${pages}`)
  return `${pages} pages from images`
})

await test('Word to PDF', async () => {
  await openTool('word-to-pdf')
  await setFiles(sample('sample.docx'))
  await processAndWait(120000)
  const file = await saveDownload()
  const pages = await pdfPages(file)
  if (pages < 1) throw new Error('no pages')
  return `${pages} PDF page(s) from DOCX`
})

// --- Image tools ------------------------------------------------------------
await test('Image Compressor', async () => {
  await openTool('image-compressor')
  await setFiles(sample('photo.png'))
  await processAndWait()
  const file = await saveDownload()
  return identify(file)
})

await test('Image Resizer', async () => {
  await openTool('image-resizer')
  await setFiles(sample('photo.png'))
  const width = page.getByLabel('Width (px)')
  await width.waitFor()
  await page.waitForFunction(
    () => {
      const input = document.querySelector('input[aria-label="Width (px)"]')
      return input && !input.disabled && input.value !== ''
    },
    null,
    { timeout: 15000 },
  )
  await width.fill('400')
  await width.press('Tab')
  await processAndWait()
  const file = await saveDownload()
  const info = identify(file)
  if (!info.includes('400x300')) throw new Error(`unexpected size: ${info}`)
  return info
})

await test('Image Converter', async () => {
  await openTool('image-converter')
  await setFiles(sample('photo.png'))
  await page.getByRole('button', { name: 'JPG', exact: true }).first().click()
  await processAndWait()
  const file = await saveDownload()
  const info = identify(file)
  if (!info.startsWith('JPEG')) throw new Error(`unexpected format: ${info}`)
  return info
})

await test('JPG to PNG', async () => {
  await openTool('jpg-to-png')
  await setFiles(sample('photo.jpg'))
  await processAndWait()
  const file = await saveDownload()
  const info = identify(file)
  if (!info.startsWith('PNG')) throw new Error(`unexpected format: ${info}`)
  return info
})

await test('PNG to JPG', async () => {
  await openTool('png-to-jpg')
  await setFiles(sample('photo.png'))
  await processAndWait()
  const file = await saveDownload()
  const info = identify(file)
  if (!info.startsWith('JPEG')) throw new Error(`unexpected format: ${info}`)
  return info
})

await test('WebP Converter', async () => {
  await openTool('webp-converter')
  await setFiles(sample('photo.webp'))
  await processAndWait()
  const file = await saveDownload()
  const info = identify(file)
  if (!info.startsWith('JPEG')) throw new Error(`unexpected format: ${info}`)
  return info
})

await test('Image Cropper', async () => {
  await openTool('image-cropper')
  await setFiles(sample('photo.png'))
  await page.locator('.reactEasyCrop_Container').waitFor({ timeout: 15000 })
  const button = page.getByRole('button', { name: 'Process file' })
  await button.waitFor()
  await page.waitForFunction(() => {
    const b = Array.from(document.querySelectorAll('button')).find((el) => el.textContent?.includes('Process file'))
    return b && !b.disabled
  }, null, { timeout: 15000 })
  await processAndWait()
  const file = await saveDownload()
  return identify(file)
})

await test('Image Rotator', async () => {
  await openTool('image-rotator')
  await setFiles(sample('photo.png'))
  await page.getByRole('button', { name: '90°' }).click()
  await processAndWait()
  const file = await saveDownload()
  const info = identify(file)
  if (!info.includes('600x800')) throw new Error(`unexpected size: ${info}`)
  return info
})

// --- Document tools ---------------------------------------------------------
await test('Text Extractor', async () => {
  await openTool('text-extractor')
  await setFiles(sample('sample-a.pdf'))
  await page.getByRole('button', { name: 'Process file' }).first().click()
  await page.waitForFunction(
    () => Array.from(document.querySelectorAll('textarea')).some((element) => element.value.includes('sample-a page 1')),
    null,
    { timeout: 90000 },
  )
  const value = await page.locator('textarea').last().inputValue()
  if (!value.includes('sample-a page 1')) throw new Error('extracted text missing')
  return `${value.length} characters extracted`
})

await test('Page Counter', async () => {
  await openTool('page-counter')
  await setFiles(sample('sample-a.pdf'))
  await page.waitForFunction(
    () => document.querySelector('.tool-panel')?.innerText.includes('3 pages'),
    null,
    { timeout: 30000 },
  )
  await page.locator('img[alt^="Page"]').waitFor({ timeout: 30000 })
  return 'count and thumbnail rendered'
})

await test('Text Comparison', async () => {
  await openTool('text-comparison')
  await page.getByRole('button', { name: 'Use sample' }).click()
  await page.getByRole('button', { name: 'Process file' }).click()
  await page.getByText(/differences|differences/).first().waitFor({ timeout: 15000 })
  if ((await page.locator('p.whitespace-pre-wrap').count()) < 2) throw new Error('side-by-side diff missing')
  return 'diff rendered'
})

await test('File Format Information', async () => {
  await openTool('file-info')
  await setFiles(sample('sample-a.pdf'))
  await page.getByText('PDF document', { exact: true }).first().waitFor({ timeout: 30000 })
  const checksum = await page.locator('p.font-mono').first().innerText()
  if (!/^[a-f0-9]{64}$/.test(checksum.trim())) throw new Error(`bad checksum: ${checksum}`)
  return 'SHA-256 + detected format'
})

// --- Productivity tools -----------------------------------------------------
await test('QR Code Generator', async () => {
  await openTool('qr-code-generator')
  await page.locator('canvas').waitFor()
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.getByRole('button', { name: /PNG · 512px/ }).click(),
  ])
  const file = path.join(DOWNLOADS, `${Date.now()}-qr.png`)
  await download.saveAs(file)
  const info = identify(file)
  if (!info.includes('512x512')) throw new Error(`unexpected QR: ${info}`)
  return info
})

await test('Barcode Generator', async () => {
  await openTool('barcode-generator')
  await page.locator('svg[role="img"]').waitFor()
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.getByRole('button', { name: 'PNG', exact: true }).click(),
  ])
  const file = path.join(DOWNLOADS, `${Date.now()}-barcode.png`)
  await download.saveAs(file)
  return identify(file)
})

await test('Word Counter', async () => {
  await openTool('word-counter')
  await page.locator('textarea').first().fill('Pakistan is a beautiful country with many languages.')
  await page.getByText('8', { exact: true }).first().waitFor({ timeout: 10000 })
  return 'Unicode-aware count rendered'
})

await test('Character Counter', async () => {
  await openTool('character-counter')
  await page.locator('textarea').first().fill('DocuFlow خوش آمدید')
  await page.getByText('18', { exact: true }).first().waitFor({ timeout: 10000 })
  return 'grapheme count rendered'
})

await test('Text Case Converter', async () => {
  await openTool('text-case-converter')
  await page.locator('textarea').first().fill('hello world')
  await page.getByRole('button', { name: 'UPPERCASE' }).click()
  const output = await page.locator('textarea').nth(1).inputValue()
  if (output !== 'HELLO WORLD') throw new Error(`got: ${output}`)
  return output
})

await test('JSON Formatter', async () => {
  await openTool('json-formatter')
  await page.getByRole('button', { name: 'Use sample' }).click()
  await page.getByRole('button', { name: 'Format' }).click()
  const output = await page.locator('pre').innerText()
  if (!output.includes('"product"')) throw new Error('formatted JSON missing')
  return 'validated + formatted'
})

await test('CSV Viewer', async () => {
  await openTool('csv-viewer')
  await setFiles(sample('data.csv'))
  await page.getByText('Karachi').first().waitFor({ timeout: 20000 })
  const rows = await page.locator('tbody tr').count()
  if (rows !== 3) throw new Error(`expected 3 rows, got ${rows}`)
  return `${rows} rows parsed`
})

console.log('\n--- page errors ---')
console.log(pageErrors.length ? pageErrors.join('\n') : 'none')
console.log('--- console errors (first 10) ---')
console.log(consoleErrors.length ? consoleErrors.slice(0, 10).join('\n') : 'none')
console.log(`\nSUMMARY: ${results.filter((r) => r.ok).length}/${results.length} passed`)
if (results.some((r) => !r.ok) || pageErrors.length) process.exitCode = 1
await browser.close()
