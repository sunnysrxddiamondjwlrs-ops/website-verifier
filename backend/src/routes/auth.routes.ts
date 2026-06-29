import { Router } from 'express';
import { login, logout, profile, refresh, register } from '@/controllers/auth.controller';
import { protect } from '@/middleware/auth';
import { authRateLimiter } from '@/middleware/rateLimiter';
import { validate } from '@/middleware/validate';
import { loginSchema, refreshSchema, registerSchema } from '@/validators/auth.validator';

export const authRoutes = Router();

authRoutes.post('/register', authRateLimiter, validate({ body: registerSchema }), register);
authRoutes.post('/login', authRateLimiter, validate({ body: loginSchema }), login);
authRoutes.post('/refresh', validate({ body: refreshSchema }), refresh);
authRoutes.post('/logout', protect, logout);
authRoutes.get('/profile', protect, profile);
