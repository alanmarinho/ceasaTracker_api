import dotenv from 'dotenv';
dotenv.config();

import express, { Response, Request } from 'express';
import logger from '@utils/logger';
import cookieParser from 'cookie-parser';
import ceasasRoutes from '@routes/ceasas';
import filesRoutes from '@routes/files';
import produtosRoutes from '@routes/produtos';
import dashboardRoutes from '@routes/dashboard';
import { SuccessReturn } from '@returns/sucessReturn';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { atualizarDestaquesCache,atualizarDestaquesProdutosCache } from '@utils/att_cache_job';

const app = express();
const port = process.env.APP_PORT || 4001;

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Muitas requisições, tente novamente mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://ceasatracker.alanmarinho.com.br',
      'https://ceasatracker.alanmarinho.com.br',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use('/ceasas', ceasasRoutes);
app.use('/files', filesRoutes);
app.use('/produtos', produtosRoutes);
app.use('/dashboard', dashboardRoutes);

app.get('/', async (req: Request, res: Response) => {
  return SuccessReturn({ msg: 'CeasaTracker API', res: res, status: 200, data: new Date() });
});

try {
  atualizarDestaquesCache();
  atualizarDestaquesProdutosCache();
} catch (err) {
  console.error(err);
}

setInterval(async () => {
  try {
    await atualizarDestaquesCache();
  } catch (err) {
    console.error(err);
  }
}, 1000 * 60 * 30); // A cada 30 minutos
setInterval(async () => {
  try {
    await atualizarDestaquesProdutosCache();
  } catch (err) {
    console.error(err);
  }
}, 1000 * 60 * 60 * 1); // A cada 1 hora

app.listen(port, () => {
  logger.info(`CeasaTracker API http://localhost:${port}`);
});
