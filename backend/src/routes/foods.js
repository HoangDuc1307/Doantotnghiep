import { Router } from 'express';
import { search, select } from '../controllers/food.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { lookupRateLimit } from '../middleware/rate-limit.js';

const router = Router();
router.get('/', authenticate, lookupRateLimit, search);
router.post('/:sourceId/select', authenticate, lookupRateLimit, select);

export default router;
