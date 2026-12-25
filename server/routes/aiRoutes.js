import { Router } from 'express';
import {
  analyzeIncident,
  chatAssistant,
  detectDuplicate,
  summarizeArea,
} from '../controllers/aiController.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = Router();
const aiLimiter = createRateLimiter({ windowMs: 60000, max: 30 });

router.use(aiLimiter);
router.post('/analyze-incident', analyzeIncident);
router.post('/chat', chatAssistant);
router.post('/summarize-area', summarizeArea);
router.post('/detect-duplicate', detectDuplicate);

export default router;
