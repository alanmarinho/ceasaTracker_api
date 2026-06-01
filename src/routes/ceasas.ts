import { Router } from 'express';
import ceasasController from '@controllers/ceasas';

const router = Router();

router.get('/', ceasasController.get_ceasas);
router.get('/destaques', ceasasController.destaques);
router.get('/:id_ceasa', ceasasController.get_ceasas);
router.get('/:id_ceasa/feiras', ceasasController.get_feiras);
router.get('/:id_ceasa/feiras/:data', ceasasController.get_feiras);

export default router;
