import path from 'path';
import multer from 'multer';
import { AppError } from '@/utils/AppError';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB — fits very large URL lists
const ALLOWED_EXTENSIONS = new Set(['.xlsx', '.csv']);

/**
 * In-memory upload for spreadsheet imports. Memory storage avoids temp-file
 * management entirely — the buffer is parsed and discarded — which is simpler
 * and safer than writing untrusted files to disk.
 */
export const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      callback(AppError.badRequest('Only .xlsx or .csv files are allowed'));
      return;
    }
    callback(null, true);
  },
}).single('file');
