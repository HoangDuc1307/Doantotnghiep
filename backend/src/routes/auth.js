import { Router } from 'express';
import { estimateProfile, login, me, register, updateProfile } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, me);
router.post('/profile/estimate', authenticate, estimateProfile);
router.patch('/profile', authenticate, updateProfile);

export default router;
