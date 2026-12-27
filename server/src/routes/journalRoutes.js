import { Router } from 'express';
import {
  getStudents,
  getEntries,
  getEntryById,
  createEntry,
  updateEntry,
  deleteEntry,
} from '../controllers/journalController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/students', authorize('teacher'), getStudents);
router.get('/', getEntries);
router.get('/:id', getEntryById);
router.post('/', authorize('teacher'), createEntry);
router.put('/:id', authorize('teacher'), updateEntry);
router.delete('/:id', authorize('teacher'), deleteEntry);

export default router;