import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";

function imageVersions(){
  const root=fileURLToPath(new URL("./public/images/",import.meta.url));
  return Object.fromEntries(readdirSync(root,{recursive:true}).filter(file=>/\.(png|jpe?g|webp|svg|avif)$/i.test(file)).map(file=>[
    "/images/"+file.replaceAll("\\","/"),createHash("sha256").update(readFileSync(join(root,file))).digest("hex").slice(0,16)
  ]));
}
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  define:{"import.meta.env.PUBLIC_IMAGE_VERSIONS":JSON.stringify(imageVersions())},
  plugins: [react()],
})
