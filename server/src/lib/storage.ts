import fs from 'fs';
import fsPromises from 'fs/promises';
import os from 'os';
import path from 'path';
import multer from 'multer';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Resolves a writable upload root directory.
 * On serverless platforms like Vercel where the code directory is read-only,
 * falls back to the OS temporary directory (/tmp/finalcircle-uploads).
 */
function resolveUploadRoot(): string {
  const configured = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : process.env.VERCEL
      ? path.join(os.tmpdir(), 'finalcircle-uploads')
      : path.resolve('uploads');

  try {
    fs.mkdirSync(configured, { recursive: true });
    fs.mkdirSync(path.join(configured, 'proofs'), { recursive: true });
    fs.mkdirSync(path.join(configured, 'banners'), { recursive: true });
    return configured;
  } catch {
    const fallback = path.join(os.tmpdir(), 'finalcircle-uploads');
    fs.mkdirSync(fallback, { recursive: true });
    fs.mkdirSync(path.join(fallback, 'proofs'), { recursive: true });
    fs.mkdirSync(path.join(fallback, 'banners'), { recursive: true });
    return fallback;
  }
}

export const UPLOAD_ROOT = resolveUploadRoot();

// Multer storage engine saving files to local disk (or /tmp in serverless)
const diskStorage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const subfolder = file.fieldname === 'banner' ? 'banners' : 'proofs';
    const targetDir = path.join(UPLOAD_ROOT, subfolder);
    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

// Allowed mime types for screenshot proofs and tournament banners
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const upload = multer({
  storage: diskStorage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(new AppError('Only image files (JPEG, PNG, WebP) up to 5MB are allowed', 400));
      return;
    }
    cb(null, true);
  },
});

export interface StorageService {
  saveFile(file: Express.Multer.File): Promise<string>;
  deleteFile(fileUrlOrPath: string): Promise<void>;
  getFileUrl(relativePath: string): string;
}

/**
 * Local Disk implementation of StorageService.
 * Can be swapped to S3StorageService, R2StorageService, or CloudinaryStorageService
 * without touching any module controllers or services.
 */
class LocalDiskStorage implements StorageService {
  async saveFile(file: Express.Multer.File): Promise<string> {
    const relative = path.relative(UPLOAD_ROOT, file.path).replace(/\\/g, '/');
    return `/uploads/${relative}`;
  }

  async deleteFile(fileUrlOrPath: string): Promise<void> {
    try {
      const cleanPath = fileUrlOrPath.replace(/^\/uploads\//, '');
      const fullPath = path.join(UPLOAD_ROOT, cleanPath);
      await fsPromises.unlink(fullPath);
    } catch (err: unknown) {
      // Ignore if file doesn't exist
      if ((err as { code?: string }).code !== 'ENOENT') {
        throw err;
      }
    }
  }

  getFileUrl(relativePath: string): string {
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      return relativePath;
    }
    return relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  }
}

export const storage: StorageService = new LocalDiskStorage();
