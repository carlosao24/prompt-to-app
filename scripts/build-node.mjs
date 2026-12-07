// Build de producción para probar EN LOCAL con un servidor Node real.
// Vercel usa el preset "vercel" (salida .vercel/output), pero ese output no se
// puede servir localmente; este script compila con el preset "node-server"
// y luego `npm run preview` levanta .output/server/index.mjs.
import { spawnSync } from "node:child_process";

process.env.NITRO_PRESET = "node-server";
process.env.NITRO_PRESET_DYNAMIC = "1";

const resultado = spawnSync("npx", ["vite", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

process.exit(resultado.status ?? 1);
