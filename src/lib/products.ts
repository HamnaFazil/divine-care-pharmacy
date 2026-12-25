import { z } from 'zod'

export const CATEGORIES = [
  'Medicines',
  'Surgical Items',
  'Food Supplements',
  'Groceries',
  'Other',
] as const

export const UNITS = [
  'tablet',
  'strip',
  'bottle',
  'box',
  'pack',
  'piece',
] as const

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Enter a product name').max(120),
  genericName: z.string().trim().max(120).optional(),
  category: z.enum(CATEGORIES),
  brand: z.string().trim().max(80).optional(),
  unit: z.enum(UNITS),
  sellingPrice: z.coerce.number().min(0, 'Price cannot be negative'),
  costPrice: z.coerce.number().min(0, 'Price cannot be negative'),
  reorderLevel: z.coerce
    .number()
    .int()
    .min(0, 'Use a whole number, 0 or more'),
  supplierName: z.string().trim().max(120).optional(),
})