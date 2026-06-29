import { catchAsync } from '@/utils/catchAsync';
import { sendSuccess } from '@/utils/apiResponse';
import { runWebsiteCheck } from '@/services/website.service';
import type { AuthenticatedRequest } from '@/types';
import type { CheckWebsiteInput } from '@/validators/website.validator';

export const checkWebsite = catchAsync(async (req, res) => {
  const { url } = req.body as CheckWebsiteInput;
  const { user } = req as AuthenticatedRequest;

  const result = await runWebsiteCheck(user!.sub, url);
  sendSuccess(res, result, 'Website checked', 201);
});
