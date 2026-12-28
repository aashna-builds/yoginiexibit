// node tools/publish.mjs   makes the public copy in .publish/, with the code drawn for its permanent address
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';
const site = 'https://aashna-builds.github.io/yoginiexibit', dir = p => fileURLToPath(new URL(p, import.meta.url));
rmSync(dir('../.publish'), { recursive: true, force: true });
cpSync(dir('../public'), dir('../.publish'), { recursive: true });
await build({ wifi: true, site, out: '../.publish' });
writeFileSync(dir('../.publish/.nojekyll'), ''); console.log('Ready in .publish for', site);
