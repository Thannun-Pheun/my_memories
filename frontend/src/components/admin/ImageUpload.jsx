import { useRef, useState } from 'react'
import { ImagePlus, Loader2, RefreshCw, X } from 'lucide-react'
import { MAX_UPLOAD_MB, uploads } from '../../services/content'
import { useToast } from '../../context/ToastContext'

// Mirrors the limit in services/content.js and storage.rules. Fail fast here
// rather than pushing 300 MB up the line before being told it was too big.
const MAX_MB = MAX_UPLOAD_MB
const MAX_BYTES = MAX_MB * 1024 * 1024

/**
 * Step 1 of the two-step upload.
 * The file goes to Firebase Storage, which answers with a download URL and the
 * object path, and those coordinates are handed back to the form. Nothing is
 * written to Firestore until the form is saved — the same as every other field.
 */
export default function ImageUpload({ value, onChange, label = 'Photo' }) {
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)
  const toast = useToast()

  const send = async (file) => {
    if (!file) return

    // Fail fast with a friendly message instead of a 400 from the server.
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG and WebP images are allowed.')
      return
    }
    if (file.size > MAX_BYTES) {
      toast.error(`That image is larger than ${MAX_MB} MB.`)
      return
    }

    setBusy(true)
    try {
      const stored = await uploads.image(file)
      onChange(stored)
      toast.success(
        stored.storage === 'firestore'
          ? 'Saved inside Firestore — Cloud Storage is not enabled for this project yet.'
          : 'Image uploaded.',
      )
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <span className="field-label">{label}</span>

      {value?.url ? (
        <div className="relative overflow-hidden rounded-xl border border-ink/10">
          <img src={value.url} alt="Selected" className="h-44 w-full object-cover" />
          <div className="absolute right-2 top-2 flex gap-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-full bg-surface/90 p-1.5 text-ink-soft shadow-card transition hover:text-rose-600"
              aria-label="Replace image"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-full bg-surface/90 p-1.5 text-ink-soft shadow-card transition hover:text-rose-600"
              aria-label="Remove image"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            send(event.dataTransfer.files?.[0])
          }}
          disabled={busy}
          className={`flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed
                      text-sm transition ${
                        dragging
                          ? 'border-rose-300 bg-rose-50/60 text-rose-600'
                          : 'border-ink/10 bg-surface text-ink-faint hover:border-rose-200 hover:text-rose-500'
                      }`}
        >
          {busy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <ImagePlus className="h-6 w-6" />
              <span>Click or drop an image</span>
              <span className="text-[11px]">JPG, PNG or WebP · up to {MAX_MB} MB</span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => send(event.target.files?.[0])}
        className="hidden"
      />
    </div>
  )
}
