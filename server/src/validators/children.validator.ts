import { z } from 'zod';

export const createChildSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z.string().min(4, 'Password must be at least 4 characters').max(100),
  openingBalance: z.number().min(0, 'Opening balance cannot be negative').default(0),
});

export type CreateChildInput = z.infer<typeof createChildSchema>;
