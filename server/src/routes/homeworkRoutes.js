import { Router } from 'express';
import {
  getHomeworkList,
  getHomeworkById,
  createHomework,
  updateHomework,
  deleteHomework,
} from '../controllers/homeworkController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', getHomeworkList);
router.get('/:id', getHomeworkById);
router.post('/', authorize('teacher'), createHomework);
router.put('/:id', authorize('teacher'), updateHomework);
router.delete('/:id', authorize('teacher'), deleteHomework);

export default router;