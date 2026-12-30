export type Service = {
  id: string
  slug: string
  name: string
  description: string | null
  duration_minutes: number
  mon_sat_open: string | null
  mon_sat_close: string | null
  sun_open: string | null
  sun_close: string | null
}

// DATABASE INTEGRATION PENDING
// Requires HA-1a (src/lib/supabase/server.ts) and TH-1a (services table and
// seed) to be merged into develop. Until then, return an empty list so the
// pages show an honest empty state instead of fake data.
//
// When the dependencies are merged, replace the body of getServices with:
//
// import { createClient } from '@/lib/supabase/server'
//
// const supabase = await createClient()
// const { data, error } = await supabase
//   .from('services')
//   .select('*')
//   .eq('is_active', true)
//   .order('sort_order')
// if (error) throw new Error('Could not load services')
// return data as Service[]
export async function getServices(): Promise<Service[]> {
  return []
}
