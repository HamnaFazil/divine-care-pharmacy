export function filterStockRows<
  T extends { name: string; status: string }
>(rows: T[], status: string, q: string): T[] {
  const search = q.trim().toLowerCase()

  return rows.filter((row) => {
    const matchesStatus = !status || row.status === status
    const matchesSearch = row.name.toLowerCase().includes(search)

    return matchesStatus && matchesSearch
  })
}

export async function loadStockScreen<T>(
  load: () => Promise<T[]>,
) {
  try {
    const products = await load()
    return { ok: true as const, products }
  } catch {
    return { ok: false as const }
  }
}