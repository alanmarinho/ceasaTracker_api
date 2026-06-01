import { z } from 'zod';

export const mainChards = z.object({
  chard_id: z.string().max(30),
});

export const searchProdutosRandom = z.object({
  quantidade: z.coerce.number().int().min(1).max(5),
  periodo_dias: z.union([
    z.literal('all'),
    z.coerce.number().int().min(1).max(3650),
  ]).optional(),
});

export const querySchema = z.object({
  q: z.string(),
});

export const productSchema = z.object({
  nome_produto: z.string().trim().min(1),
  unidade_medida: z.string().trim().min(1),
  nome_ceasa: z.string().trim().min(1),
  periodo_dias: z.union([
    z.literal('all'),
    z.coerce.number().int().min(1).max(3650),
  ]),
});
