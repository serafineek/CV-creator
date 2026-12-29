// Kopiuje biblioteki z node_modules do public/vendor, żeby strona nie łączyła się z obcymi serwerami.
import { copyFile, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const files = {
  'jspdf/dist/jspdf.umd.min.js': 'jspdf.umd.min.js',
  'pdfjs-dist/legacy/build/pdf.min.mjs': 'pdf.min.mjs',
  'pdfjs-dist/legacy/build/pdf.worker.min.mjs': 'pdf.worker.min.mjs',
  '@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2': 'mona-latin.woff2',
  '@fontsource-variable/mona-sans/files/mona-sans-latin-ext-wdth-normal.woff2': 'mona-latin-ext.woff2'
};
await mkdir(new URL('public/vendor/', root), { recursive: true });
for (const [from, to] of Object.entries(files)) await copyFile(new URL('node_modules/' + from, root), new URL('public/vendor/' + to, root));
console.log(`Skopiowano ${Object.keys(files).length} plików do public/vendor`);
