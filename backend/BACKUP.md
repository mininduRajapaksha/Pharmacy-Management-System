# Backup and recovery procedure

The backend uses MySQL logical backups. The backup script requires `mysqldump` and the restore script requires `mysql` on `PATH`; both read the same `DATABASE_URL` as Prisma.

## Manual backup

```bash
npm run db:backup
```

Set `BACKUP_DIR`, `BACKUP_RETENTION_DAYS`, and `DATABASE_URL` in the environment to customize the destination and retention policy. Backups are written with a timestamp and are not committed to Git.

## Restore

```bash
npm run db:restore -- backups/pharmacy-20261228-120000.sql
```

Always restore into a staging database first, verify row counts and application health, then schedule the production cutover. The restore script requires explicit confirmation through `CONFIRM_RESTORE=YES`.

## Automatic backups

Run `npm run db:backup` from a protected scheduler (Windows Task Scheduler, cron, or a CI runner) at least daily. Store a copy outside the application host, encrypt the backup directory, restrict access to database administrators, and retain daily backups for 30 days plus monthly backups for 12 months.

On Windows, register the daily task with:

```powershell
./scripts/register-backup-task.ps1 -StartTime "02:00"
```

The task runs `npm run db:backup` from the backend directory. Configure the task account and backup destination according to the deployment environment.

## Recovery test

At least monthly, restore the newest backup to an isolated MySQL database, run `npm run db:test` with that database's `DATABASE_URL`, verify the dashboard and report endpoints, and record the restore duration and row-count checks.
