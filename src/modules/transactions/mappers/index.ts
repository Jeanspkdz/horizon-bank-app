import { calculateAccountBalance } from "@/modules/bankAccounts/lib/balance";
import { Models } from "node-appwrite";
import {
  BankTransactionIncludeOptions,
  BankTransactionWithInclude,
  Transaction,
} from "../types";
import { z } from "zod";
import { BankAccount } from "@/modules/bankAccounts/types";
import { DefaultError } from "@/modules/core/errors";

export function mapToBankTransaction<
  IOptions extends BankTransactionIncludeOptions
>(document: Models.DefaultRow & Record<string, unknown>, include?: IOptions) {

  let schema = Transaction;

  let normalizedDocument: Record<string, unknown> = {
    ...document,
    id: document.$id,
    amount: document.source === "local" ? Number(document.amount) : -Number(document.amount),
  };

  if (include?.bankAccount) {
    schema = schema.extend({
      bankAccountId: z.string(),
      bankAccount: BankAccount,
    });

    const bankAccountId = (
      normalizedDocument.bankAccountId as Record<string, unknown>
    ).$id;
    const bankAccount = normalizedDocument.bankAccountId as Record<
      string,
      unknown
    >;
    bankAccount["id"] = bankAccount.$id;
    bankAccount["balance"] = calculateAccountBalance(Number(bankAccount.balance), Number(bankAccount.simulationBalanceDeltaCents || 0));

    normalizedDocument = {
      ...normalizedDocument,
      bankAccount,
      bankAccountId,
    };
  }

  const parsed = schema.safeParse(normalizedDocument);
  // console.log("MAP PARSED", parsed);

  if (!parsed.success) {
    console.log(parsed.error.format());
    throw new DefaultError("Failed to parse BankTransaction");
  }

  return parsed.data as BankTransactionWithInclude<IOptions>;
}
