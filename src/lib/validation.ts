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
  .max(80, 'Enter a shorter name')

export const optionalEmail = z
  .string()
  .trim()
  .email('Enter a valid email')
  .or(z.literal(''))
  .optional()

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email')
  // 254 is the maximum length of an email address (RFC 5321).
  .max(254, 'Enter a valid email')
  .email('Enter a valid email')
  .transform((value) => value.toLowerCase())

export const passwordSchema = z
  .string()
  .min(1, 'Enter your password')
  // No real password is this long; the cap just stops pointless hashing work.
  .max(200, 'Password is too long')

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

export type LoginInput = z.infer<typeof loginSchema>

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? 'Invalid input'
}
