import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// AD-11: /api sendes videre til backend, så nettleseren ser ett opphav og det trengs ingen CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
  test: {
    // Tiltak 26: filnavnet for CSV-eksporten bruker lokal tid, så testene kjører i norsk tid
    // uansett maskinens tidssone (`TZ=UTC npm test` gir samme resultat).
    env: { TZ: "Europe/Oslo" },
  },
});
