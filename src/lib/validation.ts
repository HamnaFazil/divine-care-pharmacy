import { z } from 'zod'

export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ''))
  .refine(
    (value) => /^(0|\+94)7\d{8}$/.test(value),
    'Enter a valid phone number, e.g. 077 325 4201',
  )

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Enter a name')
  .max(80)

export const optionalEmail = z
  .string()
  .trim()
  .email('Enter a valid email')
  .or(z.literal(''))
  .optional()

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? 'Invalid input'
}
