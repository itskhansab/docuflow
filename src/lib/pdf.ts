import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { PDFDocument, degrees } from '@cantoo/pdf-lib'
import JSZip from 'jszip'
import { Document, Packer, Paragraph, TextRun, PageBreak } from 'docx'
import { getExtension, stripExtension } from './utils'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export type PdfTextPage = {
  page: number
  text: string
  lines: string[]
}

export async function loadPdfJs(data: ArrayBuffer | Uint8Array) {
  const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new Uint8Array(data)
  return pdfjs.getDocument({ data: bytes }).promise
}

export async function getPdfPageCount(data: ArrayBuffer, password?: string): Promise<number> {
  try {
    const document = await PDFDocument.load(data, {
      password,
      updateMetadata: false,
    })
    return document.getPageCount()
  } catch (error) {
    if (error instanceof Error && /encrypt|password/i.test(error.message)) {
      throw new Error('This PDF is password-protected. Add the password to continue.')
    }
    throw error
  }
}

export async function isPdfEncrypted(data: ArrayBuffer): Promise<boolean> {
  try {
    const document = await PDFDocument.load(data, {
      ignoreEncryption: true,
      updateMetadata: false,
    })
    return document.isEncrypted
  } catch {
    return false
  }
}

export async function renderPdfPageToCanvas(
  pdfDocument: pdfjs.PDFDocumentProxy,
  pageNumber: number,
  scale: number,
  onProgress?: (fraction: number) => void,
): Promise<HTMLCanvasElement> {
  const page = await pdfDocument.getPage(pageNumber)
  const viewport = page.getViewport({ scale })
  const canvas = globalThis.document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(1, Math.floor(viewport.width * ratio))
  canvas.height = Math.max(1, Math.floor(viewport.height * ratio))
  const renderTask = page.render({
    canvas,
    viewport,
    background: '#ffffff',
    transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
  })
  if (onProgress) {
    renderTask.onContinue = (progress: { loaded: number; total: number }) => {
      onProgress(progress.loaded / Math.max(1, progress.total))
    }
  }
  await renderTask.promise
  page.cleanup()
  return canvas
}

export async function extractPdfText(
  document: pdfjs.PDFDocumentProxy,
  onProgress?: (fraction: number) => void,
): Promise<PdfTextPage[]> {
  const pages: PdfTextPage[] = []
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    const lines: string[] = []
    let current = ''
    let lastY: number | null = null
    for (const item of content.items) {
      if (!('str' in item)) continue
      const y = 'transform' in item ? (item.transform as number[])[5] : null
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
        if (current.trim()) lines.push(current.trim())
        current = ''
      }
      current += item.str
      if ('hasEOL' in item && item.hasEOL) {
        if (current.trim()) lines.push(current.trim())
        current = ''
      } else {
        current += ' '
      }
      if (y !== null) lastY = y
    }
    if (current.trim()) lines.push(current.trim())
    pages.push({ page: pageNumber, text: lines.join('\n'), lines })
    page.cleanup()
    onProgress?.(pageNumber / document.numPages)
  }
  return pages
}

export function textPagesToPlainText(pages: PdfTextPage[]): string {
  return pages.map((page) => `--- Page ${page.page} ---\n\n${page.text}`).join('\n\n')
}

export async function pdfPagesToDocx(
  pages: PdfTextPage[],
  filename: string,
): Promise<Blob> {
  const children: Paragraph[] = []
  pages.forEach((page, index) => {
    if (index > 0) children.push(new Paragraph({ children: [new PageBreak()] }))
    const lines = page.lines.length ? page.lines : ['[No selectable text on this page]']
    for (const line of lines) {
      const isShortHeading = line.length < 90 && line.length > 0
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: line,
              font: 'Calibri',
              size: isShortHeading && lines.length < 4 ? 28 : 22,
              bold: isShortHeading && lines.length < 4,
            }),
          ],
          spacing: { after: 120, line: 300 },
        }),
      )
    }
  })

  const document = new Document({
    creator: 'DocuFlow',
    title: stripExtension(filename),
    description: 'Text extracted locally from a PDF by DocuFlow',
    sections: [
      {
        properties: {
          page: { margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } },
        },
        children,
      },
    ],
  })
  return Packer.toBlob(document)
}

export async function mergePdfs(
  files: File[],
  onProgress?: (fraction: number) => void,
): Promise<Uint8Array> {
  const merged = await PDFDocument.create()
  merged.setProducer('DocuFlow')
  merged.setCreator('DocuFlow')
  for (let index = 0; index < files.length; index += 1) {
    const bytes = await files[index].arrayBuffer()
    const source = await PDFDocument.load(bytes, { updateMetadata: false })
    const pages = await merged.copyPages(source, source.getPageIndices())
    pages.forEach((page) => merged.addPage(page))
    onProgress?.((index + 1) / files.length)
  }
  return merged.save()
}

export async function extractPdfPages(data: ArrayBuffer, pages: number[]): Promise<Uint8Array> {
  const source = await PDFDocument.load(data, { updateMetadata: false })
  const output = await PDFDocument.create()
  const copied = await output.copyPages(
    source,
    pages.map((page) => page - 1),
  )
  copied.forEach((page) => output.addPage(page))
  output.setProducer('DocuFlow')
  output.setCreator('DocuFlow')
  return output.save()
}

export async function deletePdfPages(data: ArrayBuffer, pagesToDelete: number[]): Promise<Uint8Array> {
  const document = await PDFDocument.load(data, { updateMetadata: false })
  const remove = new Set(pagesToDelete.map((page) => page - 1))
  const keep = document.getPageIndices().filter((index) => !remove.has(index))
  if (!keep.length) throw new Error('You cannot delete every page in the document.')
  const output = await PDFDocument.create()
  const copied = await output.copyPages(document, keep)
  copied.forEach((page) => output.addPage(page))
  output.setProducer('DocuFlow')
  return output.save()
}

export async function rotatePdfPages(
  data: ArrayBuffer,
  pages: number[],
  angle: number,
): Promise<Uint8Array> {
  const document = await PDFDocument.load(data, { updateMetadata: false })
  const selected = new Set(pages.map((page) => page - 1))
  document.getPages().forEach((page, index) => {
    if (!selected.size || selected.has(index)) {
      const current = page.getRotation().angle
      page.setRotation(degrees((current + angle + 360) % 360))
    }
  })
  document.setProducer('DocuFlow')
  return document.save()
}

export type ProtectOptions = {
  password: string
  allowPrinting: boolean
  allowCopying: boolean
  allowModifying: boolean
}

export async function protectPdf(data: ArrayBuffer, options: ProtectOptions): Promise<Uint8Array> {
  const document = await PDFDocument.load(data, { updateMetadata: false })
  const ownerBytes = new Uint8Array(24)
  crypto.getRandomValues(ownerBytes)
  const ownerPassword = Array.from(ownerBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  document.encrypt({
    userPassword: options.password,
    ownerPassword,
    algorithm: 'AES-256',
    permissions: {
      printing: options.allowPrinting ? 'highResolution' : false,
      copying: options.allowCopying,
      modifying: options.allowModifying,
      annotating: options.allowModifying,
      fillingForms: options.allowModifying,
      contentAccessibility: true,
      documentAssembly: options.allowModifying,
    },
  })
  return document.save()
}

export async function unlockPdf(data: ArrayBuffer, password: string): Promise<Uint8Array> {
  // pdf-lib clears the encryption flag after a successful password-based load,
  // so encryption must be detected before decrypting the document.
  if (!(await isPdfEncrypted(data))) {
    throw new Error('This PDF is not password-protected, so there is nothing to unlock.')
  }
  let document: PDFDocument
  try {
    document = await PDFDocument.load(data, { password, updateMetadata: false })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (/password|encrypt|decrypt/i.test(message)) {
      throw new Error('That password did not work. Check it and try again.')
    }
    throw error
  }
  const output = await PDFDocument.create()
  const copied = await output.copyPages(document, document.getPageIndices())
  copied.forEach((page) => output.addPage(page))
  output.setProducer('DocuFlow')
  return output.save()
}

export type PdfImageOutput = {
  filename: string
  blob: Blob
  page: number
}

export async function pdfToImages(
  data: ArrayBuffer,
  options: { format: 'png' | 'jpeg'; scale: number; quality: number },
  onProgress?: (fraction: number, message: string) => void,
): Promise<PdfImageOutput[]> {
  const document = await loadPdfJs(data)
  const outputs: PdfImageOutput[] = []
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const canvas = await renderPdfPageToCanvas(document, pageNumber, options.scale)
    const mime = options.format === 'png' ? 'image/png' : 'image/jpeg'
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Could not encode the page image.'))),
        mime,
        options.quality,
      )
    })
    outputs.push({
      filename: `page-${String(pageNumber).padStart(3, '0')}.${options.format === 'jpeg' ? 'jpg' : 'png'}`,
      blob,
      page: pageNumber,
    })
    canvas.width = 0
    canvas.height = 0
    onProgress?.(pageNumber / document.numPages, `Rendered page ${pageNumber} of ${document.numPages}`)
  }
  await document.destroy()
  return outputs
}

export async function compressPdf(
  data: ArrayBuffer,
  options: { quality: number; scale: number },
  onProgress?: (fraction: number, message: string) => void,
): Promise<Blob> {
  const source = await loadPdfJs(data)
  const output = await PDFDocument.create()
  output.setProducer('DocuFlow')
  output.setCreator('DocuFlow')
  for (let pageNumber = 1; pageNumber <= source.numPages; pageNumber += 1) {
    const canvas = await renderPdfPageToCanvas(source, pageNumber, options.scale)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Could not compress this page.'))),
        'image/jpeg',
        options.quality,
      )
    })
    const jpeg = await output.embedJpg(await blob.arrayBuffer())
    const pdfPage = output.addPage([canvas.width * 0.75, canvas.height * 0.75])
    pdfPage.drawImage(jpeg, { x: 0, y: 0, width: pdfPage.getWidth(), height: pdfPage.getHeight() })
    canvas.width = 0
    canvas.height = 0
    onProgress?.(pageNumber / source.numPages, `Compressing page ${pageNumber} of ${source.numPages}`)
  }
  await source.destroy()
  return new Blob([await output.save()], { type: 'application/pdf' })
}

export async function imagesToPdf(
  files: File[],
  options: {
    pageSize: 'a4' | 'letter' | 'image'
    orientation: 'auto' | 'portrait' | 'landscape'
    margin: number
  },
  onProgress?: (fraction: number) => void,
): Promise<Blob> {
  const output = await PDFDocument.create()
  output.setProducer('DocuFlow')
  output.setCreator('DocuFlow')
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index]
    const { blob, width, height } = await normalizeImageForPdf(file)
    const bytes = await blob.arrayBuffer()
    let image
    if (blob.type === 'image/png') image = await output.embedPng(bytes)
    else image = await output.embedJpg(bytes)

    const isLandscape = width > height
    const orientation =
      options.orientation === 'auto'
        ? isLandscape
          ? 'landscape'
          : 'portrait'
        : options.orientation
    const base =
      options.pageSize === 'letter' ? { width: 612, height: 792 } : { width: 595.28, height: 841.89 }
    const pageWidth = orientation === 'landscape' ? base.height : base.width
    const pageHeight = orientation === 'landscape' ? base.width : base.height
    const page =
      options.pageSize === 'image'
        ? output.addPage([width * 0.75, height * 0.75])
        : output.addPage([pageWidth, pageHeight])

    const margin = options.pageSize === 'image' ? 0 : options.margin
    const availableWidth = page.getWidth() - margin * 2
    const availableHeight = page.getHeight() - margin * 2
    const imageRatio = width / height
    let drawWidth = availableWidth
    let drawHeight = drawWidth / imageRatio
    if (drawHeight > availableHeight) {
      drawHeight = availableHeight
      drawWidth = drawHeight * imageRatio
    }
    page.drawImage(image, {
      x: (page.getWidth() - drawWidth) / 2,
      y: (page.getHeight() - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    })
    onProgress?.((index + 1) / files.length)
  }
  return new Blob([await output.save()], { type: 'application/pdf' })
}

async function normalizeImageForPdf(file: File) {
  if (file.type === 'image/jpeg' || getExtension(file.name) === 'jpg' || getExtension(file.name) === 'jpeg') {
    const bitmap = await createImageBitmap(file)
    const result = { blob: file, width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return result
  }
  if (file.type === 'image/png' || getExtension(file.name) === 'png') {
    const bitmap = await createImageBitmap(file)
    const result = { blob: file, width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return result
  }
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is unavailable.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0)
  const width = bitmap.width
  const height = bitmap.height
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not convert this image.'))),
      'image/jpeg',
      0.92,
    )
  })
  return { blob, width, height }
}

export async function splitPdf(
  data: ArrayBuffer,
  groups: number[][],
  baseName: string,
  onProgress?: (fraction: number) => void,
): Promise<Blob> {
  const zip = new JSZip()
  const source = await PDFDocument.load(data, { updateMetadata: false })
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index]
    const output = await PDFDocument.create()
    const copied = await output.copyPages(
      source,
      group.map((page) => page - 1),
    )
    copied.forEach((page) => output.addPage(page))
    output.setProducer('DocuFlow')
    const bytes = await output.save()
    const label =
      group.length === 1
        ? `page-${group[0]}`
        : `pages-${group[0]}-${group[group.length - 1]}`
    zip.file(`${stripExtension(baseName)}-${label}.pdf`, bytes)
    onProgress?.((index + 1) / groups.length)
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
}

export async function docxToPdf(
  file: File,
  onProgress?: (fraction: number, message: string) => void,
): Promise<Blob> {
  const mammoth = await import('mammoth')
  onProgress?.(0.12, 'Reading Word document…')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      convertImage: mammoth.images.imgElement(async (image) => {
        const base64 = await image.read('base64')
        return { src: `data:${image.contentType};base64,${base64}` }
      }),
    },
  )
  onProgress?.(0.35, 'Rendering layout…')

  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = [
    'position:fixed',
    'left:-10000px',
    'top:0',
    'width:794px',
    'background:#ffffff',
    'color:#111111',
    'padding:64px 72px',
    'font-family:Arial,Helvetica,sans-serif',
    'font-size:12pt',
    'line-height:1.55',
    'z-index:-1',
  ].join(';')
  host.innerHTML = `
    <style>
      .docuflow-doc h1{font-size:24pt;line-height:1.2;margin:0 0 14pt;font-weight:700}
      .docuflow-doc h2{font-size:18pt;line-height:1.25;margin:18pt 0 8pt;font-weight:700}
      .docuflow-doc h3{font-size:14pt;line-height:1.3;margin:14pt 0 6pt;font-weight:700}
      .docuflow-doc p{margin:0 0 9pt}
      .docuflow-doc ul,.docuflow-doc ol{margin:0 0 10pt;padding-left:22pt}
      .docuflow-doc li{margin:0 0 4pt}
      .docuflow-doc table{border-collapse:collapse;width:100%;margin:10pt 0}
      .docuflow-doc td,.docuflow-doc th{border:1px solid #d5d7de;padding:5pt 7pt;vertical-align:top}
      .docuflow-doc img{max-width:100%;height:auto}
      .docuflow-doc a{color:#4f46e5;text-decoration:underline}
    </style>
    <div class="docuflow-doc">${result.value || '<p></p>'}</div>
  `
  document.body.appendChild(host)

  try {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const images = Array.from(host.querySelectorAll('img'))
    await Promise.all(
      images.map(
        (image) =>
          new Promise<void>((resolve) => {
            if (image.complete) return resolve()
            image.addEventListener('load', () => resolve(), { once: true })
            image.addEventListener('error', () => resolve(), { once: true })
          }),
      ),
    )
    onProgress?.(0.55, 'Building PDF pages…')
    const html2canvas = (await import('html2canvas')).default
    const canvas = await html2canvas(host, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: 794,
    })
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 36
    const usableWidth = pageWidth - margin * 2
    const imageHeight = (canvas.height * usableWidth) / canvas.width
    const usableHeight = pageHeight - margin * 2
    const imageData = canvas.toDataURL('image/jpeg', 0.92)
    const pages = Math.max(1, Math.ceil(imageHeight / usableHeight))
    for (let page = 0; page < pages; page += 1) {
      if (page > 0) pdf.addPage()
      const yOffset = page * usableHeight
      pdf.addImage(
        imageData,
        'JPEG',
        margin,
        margin - yOffset,
        usableWidth,
        imageHeight,
        undefined,
        'FAST',
      )
      onProgress?.(0.55 + (0.4 * (page + 1)) / pages, `Building page ${page + 1} of ${pages}`)
    }
    return pdf.output('blob')
  } finally {
    host.remove()
  }
}

export async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return result.value
}
