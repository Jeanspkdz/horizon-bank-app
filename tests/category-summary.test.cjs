const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  vm = require('node:vm'),
  ts = require('typescript')
const exported = {}
vm.runInNewContext(
  ts.transpileModule(fs.readFileSync('src/modules/transactions/lib/category-summary.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  { exports: exported },
)
const { collectCategorySummary } = exported
test('counts every history page, including categories outside the 14 recent rows', async () => {
  const rows = Array.from({ length: 215 }, (_, i) => ({
    $id: String(i),
    category: i < 14 ? 'other' : i < 114 ? 'FOOD_AND_DRINK' : 'travel',
  }))
  const cursors = []
  const result = await collectCategorySummary(async (cursor) => {
    cursors.push(cursor)
    const start = cursor === undefined ? 0 : rows.findIndex((row) => row.$id === cursor) + 1
    return rows.slice(start, start + 100)
  })
  assert.equal(result.total, 215)
  assert.equal(result.categories.length, 3)
  assert.equal(result.categories.find((x) => x.category === 'other').count, 14)
  assert.equal(result.categories.find((x) => x.category === 'food_and_drink').count, 100)
  assert.equal(result.categories.find((x) => x.category === 'travel').count, 101)
  assert.equal(cursors.join(','), ',99,199')
})
test('keeps all categories and normalizes category casing', async () => {
  const result = await collectCategorySummary(async () =>
    ['OTHER', 'other', 'TRAVEL', 'INCOME', 'GENERAL_MERCHANDISE', 'TRANSFER_IN'].map(
      (category, i) => ({ $id: String(i), category }),
    ),
  )
  assert.equal(result.categories.length, 5)
  assert.equal(result.categories[0].category, 'other')
  assert.equal(result.categories[0].count, 2)
})
test('empty history has a zero count and no invalid percentages', async () => {
  const result = await collectCategorySummary(async () => [])
  assert.equal(result.total, 0)
  assert.equal(result.categories.length, 0)
})
