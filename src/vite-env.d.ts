/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** URL of the reminders Worker (push/); unset = reminders not available */
  readonly VITE_PUSH_URL?: string
  /** VAPID public key (base64url) the Worker signs with */
  readonly VITE_PUSH_PUBLIC_KEY?: string
}
interface ImportMetaEnv {
  /** URL of the reports Worker (reports/); unset = the deployed quran-arabic-reports Worker */
  readonly VITE_REPORT_URL?: string
}
/** short id of this build (git commit when known), sent with problem reports */
declare const __APP_BUILD__: string
interface ImportMetaEnv {
  /** URL of the sync Worker (sync/: accounts + saved progress); unset = the deployed quran-arabic-sync Worker */
  readonly VITE_SYNC_URL?: string
}
