import { Router } from 'express';
import {
  deleteHistoryItem,
  exportHistoryFile,
  getHistory,
  getHistoryItem,
  getStats,
} from '@/controllers/history.controller';
import { authenticate } from '@/middleware/authenticate';
import { validate } from '@/middleware/validate';
import { historyIdSchema, listHistorySchema } from '@/validators/history.validator';

export const historyRoutes = Router();

historyRoutes.use(authenticate);

historyRoutes.get('/', validate({ query: listHistorySchema }), getHistory);
// Static routes must precede the dynamic ":id" route.
historyRoutes.get('/stats', getStats);
historyRoutes.get('/export', exportHistoryFile);
historyRoutes.get('/:id', validate({ params: historyIdSchema }), getHistoryItem);
historyRoutes.delete('/:id', validate({ params: historyIdSchema }), deleteHistoryItem);
