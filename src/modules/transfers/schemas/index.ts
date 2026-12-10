import { z } from "zod";
export const TransferFormSchema = z.object({
    bankAccountId: z.string().min(1, { message: "Please select a bank account" }),
    note: z.string().trim().max(500).optional(),
    recipientEmail: z
        .string()
        .email({ message: "Enter a valid email address" })
        .trim(),
    sharableId: z.coerce
        .string()
        .trim()
        .uuid({ message: "Enter a valid shareable ID" }),
    amount: z.coerce.number().finite().gte(5, { message: "The minimum amount allowed is 5" }).refine(value => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Use at most two decimal places"),
});
export type TransferFormSchema = z.infer<typeof TransferFormSchema>;
export const TransferRequestSchema = z.object({
    senderBankAccountId: z.string().min(1),
    shareableId: z.string().uuid(),
    recipientEmail: z.string().trim().email(),
    amount: z.number().finite().min(5).max(Number.MAX_SAFE_INTEGER / 100)
        .refine(value => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Use at most two decimal places"),
    note: z.string().trim().max(500).optional(),
    requestId: z.string().uuid(),
});
export type TransferRequest = z.infer<typeof TransferRequestSchema>;
