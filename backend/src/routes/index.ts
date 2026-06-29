import { Router } from 'express';
import { authRoutes } from '@/routes/auth.routes';
import { historyRoutes } from '@/routes/history.routes';
import { settingsRoutes } from '@/routes/settings.routes';
import { uploadRoutes } from '@/routes/upload.routes';
import { websiteRoutes } from '@/routes/website.routes';
import { sendSuccess } from '@/utils/apiResponse';

/**
 * Root API router. Feature routers (auth, websites, upload, history, settings)
 * are mounted here in their respective steps, keeping `app.ts` free of route
 * wiring.
 */
export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  sendSuccess(
    res,
    { status: 'ok', uptime: Math.round(process.uptime()) },
    'Backend is healthy',
  );
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/websites', websiteRoutes);
apiRouter.use('/upload', uploadRoutes);
apiRouter.use('/history', historyRoutes);
apiRouter.use('/settings', settingsRoutes);
