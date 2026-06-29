import { catchAsync } from '@/utils/catchAsync';
import { sendSuccess } from '@/utils/apiResponse';
import { importWebsitesFromSpreadsheet } from '@/services/import.service';
import { AppError } from '@/utils/AppError';
import type { AuthenticatedRequest } from '@/types';

export const importSpreadsheet = catchAsync(async (req, res) => {
  const { user, file } = req as AuthenticatedRequest & { file?: Express.Multer.File };

  if (!file) {
    throw AppError.badRequest('An .xlsx or .csv file is required');
  }

  const isCsv =
    file.originalname.toLowerCase().endsWith('.csv') || file.mimetype === 'text/csv';

  const summary = await importWebsitesFromSpreadsheet(user!.sub, file.buffer, isCsv);
  sendSuccess(res, summary, 'Import completed', 201);
});
