import { ExternalLink, Flame, KeyRound } from 'lucide-react'

const STEPS = [
  'Create a project at console.firebase.google.com (a Google account is enough).',
  'In the project, choose Add app → Web, register the site and copy the config object it prints.',
  'Paste those values into frontend/.env.local — one VITE_FIREBASE_* line per field — then restart npm run dev.',
  'Authentication → Sign-in method → enable Email/Password, then add yourself under Users.',
  'Firestore Database → Create database → then publish the rules from firestore.rules in this repo.',
  'Storage → Get started (Blaze plan) → then publish the rules from storage.rules in this repo.',
]

/**
 * Shown instead of the site when the six VITE_FIREBASE_* values are missing.
 * Without this, an unconfigured build would crash on import and leave a blank
 * page, which is a confusing way to learn that a key is empty.
 */
export default function FirebaseSetupNotice({ missing = [] }) {
  return (
    <div className="page-shell flex min-h-screen items-center justify-center py-12">
      <div className="surface w-full max-w-2xl p-7 sm:p-9">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-on-brand">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <p className="eyebrow">One step left</p>
            <h1 className="font-display text-2xl">Connect this site to Firebase</h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          Content, photos and the admin login all live in Firebase now. The app needs the web config
          for <em>your</em> project before it can read anything.
        </p>

        {missing.length > 0 && (
          <div className="mt-5 rounded-xl bg-rose-50/70 p-4">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-rose-600">
              <KeyRound className="h-3.5 w-3.5" /> Still missing
            </p>
            <ul className="mt-2 space-y-1 font-mono text-xs text-ink-soft">
              {missing.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
          </div>
        )}

        <ol className="mt-6 space-y-2.5 text-sm text-ink-soft">
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lavender text-[11px] font-medium text-ink">
                {index + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>

        <a
          href="https://console.firebase.google.com"
          target="_blank"
          rel="noreferrer"
          className="btn-primary mt-7 inline-flex"
        >
          Open Firebase console <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  )
}
