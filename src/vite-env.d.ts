/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** URL of the reminders Worker (push/); unset = reminders not available */
  readonly VITE_PUSH_URL?: string
  /** VAPID public key (base64url) the Worker signs with */
  readonly VITE_PUSH_PUBLIC_KEY?: string
}
