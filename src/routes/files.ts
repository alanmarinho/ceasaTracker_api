import { Router } from 'express';
import filesController from '@controllers/files';

const router = Router();

router.get('/tabela/:id_tabela', filesController.get_tabela);

export default router;
