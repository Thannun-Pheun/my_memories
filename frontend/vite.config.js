import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on every interface so both http://localhost:5173 and
    // http://127.0.0.1:5173 work (macOS resolves localhost to ::1 first).
    host: true,
    port: 5173,
  },
  optimizeDeps: {
    /**
     * Pre-bundle Firebase explicitly. Without this, adding or upgrading the SDK
     * leaves a stale dependency cache and the dev server answers the HTML but
     * hangs forever on the first `firebase/*` module request.
     */
    include: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/storage'],
  },
  build: {
    rollupOptions: {
      output: {
        /**
         * Firebase is the backend now, so it is a large, rarely-changing
         * dependency. Its own chunk keeps it out of the app bundle and lets the
         * browser cache it across deploys, while each lazy page keeps its
         * separate small file.
         */
        manualChunks: {
          firebase: [
            'firebase/app',
            'firebase/auth',
            'firebase/firestore',
            'firebase/storage',
          ],
        },
      },
    },
  },
})
