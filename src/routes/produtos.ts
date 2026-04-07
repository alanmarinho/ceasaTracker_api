import { Router } from 'express';
import produtosController from '@controllers/produtos';

const router = Router();

router.get('/:id_tabela', produtosController.get_produtos);

export default router;
