const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  vm = require('node:vm'),
  ts = require('typescript')
const helpers = {}
vm.runInNewContext(
  ts.transpileModule(fs.readFileSync('src/modules/bankAccounts/lib/balance.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  { exports: helpers },
)
const { calculateAccountBalance: balance, calculateTotalBalance: total } = helpers
test('own-account transfers change both balances while preserving the total', () => {
  const checking = balance(100, -505),
    savings = balance(200, 505)
  assert.equal(checking, 94.95)
  assert.equal(savings, 205.05)
  assert.equal(total([checking, savings]), 300)
})
test('outgoing and incoming transfers across users affect their respective totals', () => {
  assert.equal(total([balance(100, -500), balance(200)]), 295)
  assert.equal(total([balance(100, 500)]), 105)
})
test('a refreshed Plaid baseline retains the committed local adjustment', () => {
  assert.equal(balance(125, -500), 120)
})
test('totals handle cents, empty accounts, and negative balances', () => {
  assert.equal(total([0.1, 0.2]), 0.3)
  assert.equal(total([]), 0)
  assert.equal(total([balance(0, -105), balance(2, 5)]), 1)
})
