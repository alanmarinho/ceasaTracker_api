import { z } from 'zod';

export const getTabelaSchema = z.object({
  query: z.string().max(50),
});
