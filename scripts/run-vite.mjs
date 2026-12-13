import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const realRoot = fs.realpathSync(path.resolve(scriptDir, '..'));
const tmpDir = path.join(realRoot, 'node_modules', '.tmp');
fs.mkdirSync(tmpDir, { recursive: true });

const viteBin = path.join(realRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const child = spawn(process.execPath, [viteBin, ...process.argv.slice(2)], {
  cwd: realRoot,
  stdio: 'inherit',
  env: {
    ...process.env,
    TEMP: tmpDir,
    TMP: tmpDir,
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
