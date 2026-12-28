import { createReadStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import 'dotenv/config';

const backupPath = process.argv[2];
if (!backupPath || process.env.CONFIRM_RESTORE !== 'YES') {
  console.error('Usage: CONFIRM_RESTORE=YES npm run db:restore -- <backup.sql>');
  process.exit(1);
}
const databaseUrl = new URL(process.env.DATABASE_URL || 'mysql://localhost:3306/pharmacy_management');
const restore = spawn('mysql', ['--host', databaseUrl.hostname, '--port', databaseUrl.port || '3306', '--user', decodeURIComponent(databaseUrl.username), databaseUrl.pathname.slice(1)], { env: { ...process.env, MYSQL_PWD: decodeURIComponent(databaseUrl.password) }, stdio: ['pipe', 'inherit', 'pipe'] });
createReadStream(resolve(backupPath)).pipe(restore.stdin);
let errors = '';
restore.stderr.on('data', (chunk) => { errors += chunk; });
await new Promise((resolvePromise, reject) => { restore.on('error', reject); restore.on('close', (code) => code === 0 ? resolvePromise() : reject(new Error(errors || `mysql exited with code ${code}`))); });
console.log(`Database restored from ${resolve(backupPath)}`);
