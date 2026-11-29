import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Toggle } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { protectPdf } from '../../lib/pdf'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function ProtectPdf() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [allowPrinting, setAllowPrinting] = useState(true)
  const [allowCopying, setAllowCopying] = useState(true)
  const [allowModifying, setAllowModifying] = useState(false)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error: readError } = usePdfDocument(file)
  const process = useProcess()

  const passwordError = password && password.length < 6 ? t('toolUi.passwordTooShort') : ''
  const confirmError = confirm && password !== confirm ? t('toolUi.passwordMismatch') : ''
  const valid = Boolean(file && password.length >= 6 && password === confirm)

  const reset = () => {
    setFile(null)
    setPassword('')
    setConfirm('')
    setShow(false)
    setAllowPrinting(true)
    setAllowCopying(true)
    setAllowModifying(false)
    setResult(null)
    setRejected([])
    process.reset()
  }

  const run = async () => {
    if (!file || !valid) return
    setResult(null)
    await process.run(async (report) => {
      const buffer = await file.arrayBuffer()
      report(20, 'Encrypting document…')
      const bytes = await protectPdf(buffer, { password, allowPrinting, allowCopying, allowModifying })
      report(95, t('common.done'))
      setResult({
        blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        filename: `${stripExtension(file.name)}-protected.pdf`,
      })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<LockKeyhole className="size-4 text-brand-500" aria-hidden="true" />}>
        <PdfSource
          file={file}
          onFile={(next) => {
            setFile(next)
            setResult(null)
            process.reset()
          }}
          pageCount={pageCount}
          loading={loading}
          error={readError || undefined}
          onRejected={setRejected}
        />
        {encrypted && <Alert variant="warning" className="mt-3">{t('toolUi.encryptedPdf')} This document already has encryption.</Alert>}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
      </WorkbenchSection>

      {file && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <Field label={t('toolUi.password')} htmlFor="protect-password" hint={t('toolUi.passwordHint')}>
              <div className="relative">
                <input
                  id="protect-password"
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input pe-10"
                  autoComplete="new-password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShow((value) => !value)}
                  className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </Field>
            <Field label={t('toolUi.confirmPassword')} htmlFor="protect-confirm" className="mt-3">
              <input
                id="protect-confirm"
                type={show ? 'text' : 'password'}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="input"
                autoComplete="new-password"
                placeholder="••••••••"
              />
            </Field>
            {(passwordError || confirmError) && (
              <p className="mt-2 text-[11px] font-semibold text-red-600 dark:text-red-300">{passwordError || confirmError}</p>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <p className="mb-1 text-[13px] font-bold text-ink dark:text-white">{t('toolUi.permissions')}</p>
            <Toggle checked={allowPrinting} onChange={setAllowPrinting} label={t('toolUi.allowPrinting')} />
            <Toggle checked={allowCopying} onChange={setAllowCopying} label={t('toolUi.allowCopying')} />
            <Toggle checked={allowModifying} onChange={setAllowModifying} label={t('toolUi.allowModifying')} />
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200/60 bg-emerald-50/60 px-3 py-2 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]">
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-200">AES-256 · {t('toolUi.processingInBrowser')}</span>
            </div>
          </div>

          {process.error && <Alert variant="error" className="sm:col-span-2">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || 'Encrypting…'} className="sm:col-span-2" />
          )}

          {result ? (
            <ResultCard result={result} onReset={reset} className="sm:col-span-2" />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 sm:col-span-2 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="max-w-md text-[11px] leading-relaxed text-muted dark:text-white/40">
                {t('toolUi.encryptedNote')} DocuFlow cannot recover a lost password.
              </p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
                disabled={!valid}
                loading={process.status === 'working'}
              >
                {t('common.process')}
              </Button>
            </div>
          )}
          <LocalNote />
        </div>
      )}
    </Workbench>
  )
}
