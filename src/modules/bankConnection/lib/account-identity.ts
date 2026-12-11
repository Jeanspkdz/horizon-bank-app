import { createHash } from 'node:crypto'

export function bankAccountIdentity(account: string, routing: string): string {
  return createHash('sha256')
    .update(JSON.stringify([routing, account]))
    .digest('hex')
}
