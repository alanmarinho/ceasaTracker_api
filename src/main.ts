import dotenv from 'dotenv';
dotenv.config();

import express, { Response, Request } from 'express';
import logger from '@utils/logger';
import cookieParser from 'cookie-parser';
import ceasasRoutes from '@routes/ceasas';
import filesRoutes from '@routes/files';
import produtosRoutes from '@routes/produtos';
import { SuccessReturn } from '@returns/sucessReturn';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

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

app.get('/', async (req: Request, res: Response) => {
  return SuccessReturn({ msg: 'CeasaTracker API', res: res, status: 200, data: new Date() });
});

app.listen(port, () => {
  logger.info(`CeasaTracker API http://localhost:${port}`);
});
