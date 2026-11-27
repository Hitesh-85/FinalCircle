import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';
import { AppError } from '../middleware/errorHandler.js';

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR ?? 'uploads');

// Ensure base upload directory exists on startup
await fs.mkdir(UPLOAD_ROOT, { recursive: true });
await fs.mkdir(path.join(UPLOAD_ROOT, 'proofs'), { recursive: true });
await fs.mkdir(path.join(UPLOAD_ROOT, 'banners'), { recursive: true });

// Multer storage engine saving files to local disk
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
 * Can be swapped to S3StorageService or CloudinaryStorageService later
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
      await fs.unlink(fullPath);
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
