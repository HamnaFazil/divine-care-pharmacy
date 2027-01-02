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

const numericField = (message: string) =>
  z.union([
    z.number(),
    z.string().trim().min(1, message),
  ]).transform((value) => Number(value))

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Enter a product name').max(120),

  genericName: z.string().trim().max(120).optional(),

  category: z.enum(CATEGORIES),

  brand: z.string().trim().max(80).optional(),

  unit: z.enum(UNITS),

  sellingPrice: numericField('Enter selling price').pipe(
    z.number().finite().min(0, 'Price cannot be negative'),
  ),

  costPrice: numericField('Enter cost price').pipe(
    z.number().finite().min(0, 'Price cannot be negative'),
  ),

  reorderLevel: numericField('Enter reorder level').pipe(
    z.number().finite().int().min(0, 'Use a whole number, 0 or more'),
  ),

  supplierName: z.string().trim().max(120).optional(),
})