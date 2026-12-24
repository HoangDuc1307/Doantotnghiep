import { Router } from 'express';
import { estimateProfile, login, me, register, updateProfile } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authRateLimit } from '../middleware/rate-limit.js';

const router = Router();

router.post('/register', authRateLimit, register);
router.post('/login', authRateLimit, login);
router.get('/me', authenticate, me);
router.post('/profile/estimate', authenticate, estimateProfile);
router.patch('/profile', authenticate, updateProfile);

export default router;
