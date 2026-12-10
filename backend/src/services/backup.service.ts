import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';

export class BackupService {
  createBackup(): { fileName: string; filePath: string; sizeBytes: number } {
    if (!fs.existsSync(env.dbPath)) {
      throw new Error('Database file does not exist');
    }

    const backupDir = env.backupDir ?? path.join(path.dirname(env.dbPath), 'backups');
    fs.mkdirSync(backupDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `chitfund-${timestamp}.db`;
    const filePath = path.join(backupDir, fileName);

    fs.copyFileSync(env.dbPath, filePath);
    const stat = fs.statSync(filePath);

    return { fileName, filePath, sizeBytes: stat.size };
  }

  listBackups(): Array<{ fileName: string; filePath: string; sizeBytes: number; createdAt: string }> {
    const backupDir = env.backupDir ?? path.join(path.dirname(env.dbPath), 'backups');
    if (!fs.existsSync(backupDir)) return [];

    return fs.readdirSync(backupDir)
      .filter((file) => file.endsWith('.db'))
      .map((fileName) => {
        const filePath = path.join(backupDir, fileName);
        const stat = fs.statSync(filePath);
        return { fileName, filePath, sizeBytes: stat.size, createdAt: stat.mtime.toISOString() };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  pruneBackups(retain = 30): number {
    const backups = this.listBackups();
    const removals = backups.slice(Math.max(0, retain));
    for (const backup of removals) {
      fs.unlinkSync(backup.filePath);
    }
    return removals.length;
  }
}
