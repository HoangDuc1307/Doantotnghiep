import { Router } from 'express';
import { confirm, resolve } from '../controllers/nutrition.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();
router.use(authenticate);
router.post('/resolve', resolve);
router.post('/confirm', confirm);

export default router;
