import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
// Static export: Cloudflare Pages serves the built site from out/, and functions/ runs the API.
export default { output: 'export', images: { unoptimized: true }, turbopack: { root }, outputFileTracingRoot: root };
