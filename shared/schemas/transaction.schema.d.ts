import { z } from 'zod';
export declare const CreateTransactionSchema: z.ZodObject<{
    userId: z.ZodString;
    type: z.ZodEnum<{
        EXPENSE: "EXPENSE";
        INCOME: "INCOME";
    }>;
    amount: z.ZodNumber;
    category: z.ZodString;
    description: z.ZodString;
    date: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;
