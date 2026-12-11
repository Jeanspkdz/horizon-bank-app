export interface CategorySummary {
  total: number
  categories: { category: string; count: number; percentage: number }[]
}

export async function collectCategorySummary(
  readPage: (cursor?: string) => Promise<{ $id: string; category: unknown }[]>,
  pageSize = 100,
): Promise<CategorySummary> {
  const counts = new Map<string, number>()
  let total = 0
  let cursor: string | undefined
  for (;;) {
    const rows = await readPage(cursor)
    for (const row of rows) {
      const category =
        typeof row.category === 'string' && row.category.trim()
          ? row.category.trim().toLowerCase()
          : 'other'
      counts.set(category, (counts.get(category) ?? 0) + 1)
      total++
    }
    if (rows.length < pageSize) break
    cursor = rows[rows.length - 1].$id
  }
  return {
    total,
    categories: [...counts]
      .map(([category, count]) => ({
        category,
        count,
        percentage: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category)),
  }
}
