import { z } from 'zod';

export const getFeirasSchema = z.object({
  query: z.string().max(50),
  
});
