"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateTransactionSchema = void 0;
const zod_1 = require("zod");
exports.CreateTransactionSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid('El ID de usuario debe ser un UUID válido'),
    type: zod_1.z.enum(['EXPENSE', 'INCOME'], {
        error: 'El tipo debe ser EXPENSE o INCOME',
    }),
    amount: zod_1.z
        .number({ error: 'El monto debe ser un número válido' })
        .positive('El monto debe ser mayor a 0'),
    category: zod_1.z
        .string()
        .trim()
        .min(2, 'La categoría debe tener al menos 2 caracteres')
        .max(50, 'La categoría no puede superar 50 caracteres'),
    description: zod_1.z
        .string()
        .trim()
        .min(3, 'La descripción debe tener al menos 3 caracteres')
        .max(120, 'La descripción no puede superar 120 caracteres'),
    date: zod_1.z.string().optional(),
});
//# sourceMappingURL=transaction.schema.js.map