import { mkdir, readdir, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backupDirectory = resolve(process.env.BACKUP_DIR || join(root, 'backups'));
const retentionDays = Number(process.env.BACKUP_RETENTION_DAYS || 30);
const databaseUrl = new URL(process.env.DATABASE_URL || 'mysql://localhost:3306/pharmacy_management');
const filename = `pharmacy-${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}.sql`;
const output = join(backupDirectory, filename);

await mkdir(backupDirectory, { recursive: true });
const args = ['--host', databaseUrl.hostname, '--port', databaseUrl.port || '3306', '--user', decodeURIComponent(databaseUrl.username), '--single-transaction', '--routines', '--events', databaseUrl.pathname.slice(1)];
const dump = spawn('mysqldump', args, { env: { ...process.env, MYSQL_PWD: decodeURIComponent(databaseUrl.password) }, stdio: ['ignore', 'pipe', 'pipe'] });
const stream = createWriteStream(output);
dump.stdout.pipe(stream);
let errorOutput = '';
dump.stderr.on('data', (chunk) => { errorOutput += chunk; });
await new Promise((resolvePromise, reject) => {
  dump.on('error', reject);
  dump.on('close', (code) => code === 0 ? resolvePromise() : reject(new Error(errorOutput || `mysqldump exited with code ${code}`)));
});
const cutoff = Date.now() - retentionDays * 86400000;
for (const entry of await readdir(backupDirectory, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.sql')) {
    const path = join(backupDirectory, entry.name);
    const { mtimeMs } = await (await import('node:fs/promises')).stat(path);
    if (mtimeMs < cutoff) await rm(path);
  }
}
console.log(`Backup created: ${output}`);
