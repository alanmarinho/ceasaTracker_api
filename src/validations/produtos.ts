import { z } from 'zod';

export const search = z.object({
  q: z.coerce.string()
});
