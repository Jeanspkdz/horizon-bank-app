/** Plaid is the baseline; local transfers contribute only their committed adjustment. */
export function calculateAccountBalance(baseBalance: number, adjustmentCents = 0): number {
  return (Math.round(baseBalance * 100) + adjustmentCents) / 100;
}

/** Sum displayed account balances in cents to avoid floating-point drift. */
export function calculateTotalBalance(balances: number[]): number {
  return balances.reduce((totalCents, balance) => totalCents + Math.round(balance * 100), 0) / 100;
}
