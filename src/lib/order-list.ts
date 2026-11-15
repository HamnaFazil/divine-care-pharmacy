export const suggestQuantity = (reorderLevel: number, currentStock: number) =>
  Math.max(reorderLevel * 2 - currentStock, 1);

export type OrderLine = {
  productId: string;
  name: string;
  unit: string;
  supplierName: string | null;
  quantity: number;
};

export function groupBySupplier(lines: OrderLine[]) {
  const map = new Map<string, OrderLine[]>();

  for (const l of lines) {
    const key = l.supplierName?.trim() || 'No supplier set';

    map.set(key, [...(map.get(key) ?? []), l]);
  }

  return [...map.entries()].map(([supplier, lines]) => ({
    supplier,
    lines,
  }));
}

export function orderListToText(
  groups: ReturnType<typeof groupBySupplier>,
  date: string
) {
  return groups
    .map(
      (g) =>
        `Order for ${g.supplier} - ${date}\n` +
        g.lines
          .map((l) => `- ${l.name}: ${l.quantity} ${l.unit}`)
          .join('\n')
    )
    .join('\n\n');
}