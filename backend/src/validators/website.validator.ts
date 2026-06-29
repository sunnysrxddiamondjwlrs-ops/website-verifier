import { z } from 'zod';
import { normalizeUrl } from '@/utils/url';

export const checkWebsiteSchema = z.object({
  url: z
    .string()
    .trim()
    .min(3, 'A website URL is required')
    .transform(normalizeUrl)
    .pipe(z.string().url('A valid website URL is required')),
});

export type CheckWebsiteInput = z.infer<typeof checkWebsiteSchema>;
