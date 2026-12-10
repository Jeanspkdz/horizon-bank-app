import type { BankAccount } from "@/modules/bankAccounts/types";
import { buildAccountTabs } from "../lib/account-tabs";
import { TransactionsTable } from "@/modules/transactions/components/transaction-table";
import { Transaction } from "@/modules/transactions/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

interface TransactionsTabProps {
  bankAccounts: BankAccount[];
  transactions: Transaction[];
}

export const TransactionsTab = ({ bankAccounts, transactions }: TransactionsTabProps) => {
  const accounts = buildAccountTabs(bankAccounts, transactions);

  return (
    <>
      <h2 className="text-2xl font-bold mb-4">Recent Transactions</h2>

      <Tabs defaultValue={accounts[0]?.id}>
        <TabsList className="bg-transparent flex flex-wrap gap-y-2">
          {accounts.map(({ id, name }) => (
            <TabsTrigger
              value={id}
              key={id}
              className="data-[state=active]:border-b-2 data-[state=active]:border-b-brand-blue data-[state=active]:text-brand-blue data-[state=active]:bg-transparent data-[state=active]:shadow-none rounded-none px-6 py-4"
            >
              {name}
            </TabsTrigger>
          ))}
        </TabsList>

        {accounts.map(({ id, transactions: value }) => (
          <TabsContent value={id} key={id} className="mt-6">
            <TransactionsTable data={value} showFull={false} />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
};
