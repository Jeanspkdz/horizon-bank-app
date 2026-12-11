const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  vm = require('node:vm'),
  ts = require('typescript')
const exportsObject = {}
vm.runInNewContext(
  ts.transpileModule(fs.readFileSync('src/modules/transfers/schemas/index.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  { exports: exportsObject, require },
)
const schema = exportsObject.TransferRequestSchema
const valid = {
  senderBankAccountId: 'source',
  shareableId: crypto.randomUUID(),
  recipientEmail: 'recipient@example.test',
  amount: 5,
  requestId: crypto.randomUUID(),
}
test('accepts cents and trims the optional note', () => {
  assert.equal(schema.parse({ ...valid, amount: 5.01, note: '  hello  ' }).note, 'hello')
})
for (const amount of [0, -5, 4.99, 5.001, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
  test('rejects invalid transfer amount ' + amount, () =>
    assert.equal(schema.safeParse({ ...valid, amount }).success, false),
  )
}
test('requires a valid idempotency key and recipient', () => {
  assert.equal(schema.safeParse({ ...valid, requestId: 'invalid' }).success, false)
  assert.equal(schema.safeParse({ ...valid, recipientEmail: 'invalid' }).success, false)
  assert.equal(schema.safeParse({ ...valid, note: 'x'.repeat(501) }).success, false)
})
