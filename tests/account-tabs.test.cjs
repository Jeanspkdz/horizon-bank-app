const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  vm = require('node:vm'),
  ts = require('typescript')
function load(file) {
  const exports = {}
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    { exports, require },
  )
  return exports
}
const { buildAccountTabs } = load('src/modules/core/lib/account-tabs.ts')
const { bankAccountIdentity } = load('src/modules/bankConnection/lib/account-identity.ts')
test('tabs retain separate accounts with identical names and transactions stay with their account', () => {
  const tabs = buildAccountTabs(
    [
      { id: 'a', name: 'Checking', shareableId: 'id-1111' },
      { id: 'b', name: 'Checking', shareableId: 'id-2222' },
    ],
    [
      { bankAccountId: 'a', id: 'transaction-a' },
      { bankAccountId: 'b', id: 'transaction-b' },
    ],
  )
  assert.equal(tabs.length, 2)
  assert.notEqual(tabs[0].name, tabs[1].name)
  assert.equal(tabs[0].transactions[0].id, 'transaction-a')
  assert.equal(tabs[1].transactions[0].id, 'transaction-b')
})
test('a newly linked account has a tab even before transactions arrive', () => {
  const tabs = buildAccountTabs([{ id: 'a', name: 'Savings', shareableId: 'id-1234' }], [])
  assert.equal(tabs.length, 1)
  assert.equal(tabs[0].id, 'a')
  assert.equal(tabs[0].transactions.length, 0)
})
test('bank identity matches across Plaid Items and distinguishes bank numbers and routing', () => {
  assert.equal(bankAccountIdentity('1234', '001'), bankAccountIdentity('1234', '001'))
  assert.notEqual(bankAccountIdentity('1234', '001'), bankAccountIdentity('5678', '001'))
  assert.notEqual(bankAccountIdentity('1234', '001'), bankAccountIdentity('1234', '002'))
  assert.equal(bankAccountIdentity('1234', '001').includes('1234'), false)
})
