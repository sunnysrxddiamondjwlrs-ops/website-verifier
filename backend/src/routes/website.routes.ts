import { Router } from 'express';
import { checkWebsite } from '@/controllers/website.controller';
import { authenticate } from '@/middleware/authenticate';
import { validate } from '@/middleware/validate';
import { checkWebsiteSchema } from '@/validators/website.validator';

export const websiteRoutes = Router();

// Accepts a session JWT or an x-api-key for programmatic access.
websiteRoutes.use(authenticate);

websiteRoutes.post('/check', validate({ body: checkWebsiteSchema }), checkWebsite);
