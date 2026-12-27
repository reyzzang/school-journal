import { Router } from 'express';
import {
  generateProgressSummary,
  generateHomeworkDraft,
} from '../controllers/aiController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/progress-summary', generateProgressSummary);
router.post('/generate-homework', authorize('teacher'), generateHomeworkDraft);

export default router;