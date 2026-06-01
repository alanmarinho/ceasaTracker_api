import { Router } from 'express';
import Dashboard from '@controllers/dashboard';

const router = Router();

router.get('/search-product', Dashboard.search_produtos);
router.get('/random-products', Dashboard.search_produtos_random);
router.get('/chards', Dashboard.main_chards);

export default router;
    