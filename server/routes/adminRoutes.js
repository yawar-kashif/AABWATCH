import { Router } from 'express';
import { addAdminNote, updateIncidentStatus } from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.patch('/incidents/:id/status', updateIncidentStatus);
router.post('/incidents/:id/notes', addAdminNote);

export default router;
