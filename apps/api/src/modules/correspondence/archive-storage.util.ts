import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BadRequestException } from '@nestjs/common';

export interface UploadedArchiveFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_MIMES: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export const ARCHIVE_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export function resolveArchivesDir(): string {
  const configured = process.env.ARCHIVE_DATA_DIR?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.resolve(process.cwd(), 'data', 'archives');
}

export function computeRetentionUntil(
  documentDateIso: string,
  retentionYears: number,
): string {
  const [yStr, mStr, dStr] = documentDateIso.split('-');
  const y = Number.parseInt(yStr ?? '2026', 10);
  const m = Number.parseInt(mStr ?? '1', 10);
  const d = Number.parseInt(dStr ?? '1', 10);
  const target = new Date(Date.UTC(y + retentionYears, m - 1, d));
  return target.toISOString().slice(0, 10);
}

export async function saveArchiveFileToDisk(
  file: UploadedArchiveFile | undefined,
): Promise<{
  storagePath: string;
  sha256Checksum: string;
  mimeType: string;
  fileSize: number;
  originalFilename: string;
}> {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new BadRequestException('File dokumen arsip wajib diunggah');
  }
  const ext = ALLOWED_MIMES[file.mimetype];
  if (!ext) {
    throw new BadRequestException(
      'Format file arsip harus PDF, JPG, atau PNG',
    );
  }
  if (file.size > ARCHIVE_MAX_BYTES) {
    throw new BadRequestException('Ukuran file arsip maksimal 10 MB');
  }

  const dir = resolveArchivesDir();
  await fs.mkdir(dir, { recursive: true });

  const sha256Checksum = crypto
    .createHash('sha256')
    .update(file.buffer)
    .digest('hex');
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const absolutePath = path.join(dir, filename);

  await fs.writeFile(absolutePath, file.buffer);

  return {
    storagePath: filename,
    sha256Checksum,
    mimeType: file.mimetype,
    fileSize: file.size,
    originalFilename: path.basename(file.originalname || `arsip${ext}`),
  };
}

export function resolveSafeArchiveFilePath(storagePath: string): string {
  const dir = resolveArchivesDir();
  const base = path.basename(storagePath);
  const full = path.resolve(dir, base);
  if (!full.startsWith(dir)) {
    throw new BadRequestException('Path file arsip tidak valid');
  }
  return full;
}

export async function removeArchiveFileQuietly(storagePath: string): Promise<void> {
  try {
    const full = resolveSafeArchiveFilePath(storagePath);
    await fs.unlink(full);
  } catch {
    // Ignore missing physical file during cleanup
  }
}
