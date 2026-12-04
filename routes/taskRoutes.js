import { Router } from 'express';
import * as tasks from '../controllers/taskController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/create', tasks.create);
router.get('/getAll', tasks.getAll);
router.get('/getById/:id', tasks.getById);
router.patch('/update/:id', tasks.update);
router.delete('/delete/:id', tasks.remove);
router.patch('/updateStatus/:id', tasks.updateStatus);
router.get('/statistics', tasks.statistics);

export default router;
