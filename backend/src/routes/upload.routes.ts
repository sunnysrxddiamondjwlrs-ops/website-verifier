import { Router } from 'express';
import { importSpreadsheet } from '@/controllers/upload.controller';
import { authenticate } from '@/middleware/authenticate';
import { uploadSpreadsheet } from '@/middleware/upload';

export const uploadRoutes = Router();

uploadRoutes.use(authenticate);

uploadRoutes.post('/excel', uploadSpreadsheet, importSpreadsheet);
