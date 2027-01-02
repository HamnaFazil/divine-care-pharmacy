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

export const SERVICES_SELECT =
  'id, slug, name, description, duration_minutes, mon_sat_open, mon_sat_close, sun_open, sun_close'

/**
 * The small part of the Supabase query builder that the public service list
 * uses. Keeping it structural lets the unit tests pass a plain fake object
 * without a database or environment variables.
 */
export type ServicesClient = {
  from: (table: 'services') => {
    select: (columns: string) => {
      eq: (
        column: 'is_active',
        value: boolean,
      ) => {
        order: (
          column: 'sort_order',
          options?: { ascending?: boolean },
        ) => PromiseLike<{ data: unknown; error: unknown }>
      }
    }
  }
}

/**
 * Reads only active services, in the order set by staff. Any database error
 * is logged and turned into an empty list, so the pages show their honest
 * "service list is not available" state instead of failing to render.
 */
export async function queryActiveServices(
  client: ServicesClient,
): Promise<Service[]> {
  try {
    const { data, error } = await client
      .from('services')
      .select(SERVICES_SELECT)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('queryActiveServices: could not load services', error)
      return []
    }

    return Array.isArray(data) ? (data as Service[]) : []
  } catch (error) {
    console.error('queryActiveServices: could not load services', error)
    return []
  }
}

/**
 * Public service list for the Home and Services pages.
 *
 * Uses the shared Supabase server client (anon key, row-level security), not
 * the admin client. The anon read policy on `services` returns active rows
 * only; the `.eq('is_active', true)` filter makes that intent explicit.
 *
 * The `services` table comes from TH-1a, which is not merged into `develop`
 * yet. Until that migration is applied, the query fails and this function
 * returns an empty list, which the pages already show as a friendly message.
 */
export async function getServices(): Promise<Service[]> {
  try {
    // Loaded inside the function so unit tests can import this module
    // without the Next.js server runtime.
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    return await queryActiveServices(supabase as unknown as ServicesClient)
  } catch (error) {
    // Let Next.js handle its own control-flow errors, such as the prerender
    // signal thrown by cookies(), instead of swallowing them as "no data".
    // Outside the Next.js runtime (plain Node unit tests) that module is not
    // available, and there is no framework error to rethrow.
    const nextNavigation = await import('next/navigation').catch(() => null)
    nextNavigation?.unstable_rethrow(error)
    console.error('getServices: could not load services', error)
    return []
  }
}
