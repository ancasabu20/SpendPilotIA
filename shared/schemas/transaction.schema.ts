import { z } from 'zod';

export const CreateTransactionSchema = z.object({
  userId: z.string().uuid('El ID de usuario debe ser un UUID válido'),
  type: z.enum(['EXPENSE', 'INCOME'], {
    error: 'El tipo debe ser EXPENSE o INCOME',
  }),
  amount: z
    .number({ error: 'El monto debe ser un número válido' })
    .positive('El monto debe ser mayor a 0'),
  category: z
    .string()
    .trim()
    .min(2, 'La categoría debe tener al menos 2 caracteres')
    .max(50, 'La categoría no puede superar 50 caracteres'),
  description: z
    .string()
    .trim()
    .min(3, 'La descripción debe tener al menos 3 caracteres')
    .max(120, 'La descripción no puede superar 120 caracteres'),
  date: z.string().optional(),
});

export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;
