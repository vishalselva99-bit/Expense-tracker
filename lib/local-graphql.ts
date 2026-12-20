import { graphql } from "graphql";
import { schema } from "@/lib/graphql-schema";

type Transaction = {
  id: string;
  title: string;
  merchant: string;
  amount: number;
  category: string;
  kind: "INCOME" | "EXPENSE";
  date: string;
  createdAt: string;
  note: string;
};

type TransactionInput = Omit<Transaction, "id" | "createdAt">;
type StoredTransaction = Omit<Transaction, "createdAt"> & { createdAt?: string };

const STORAGE_KEY = "pennywise.transactions.v1";

function isTransaction(value: unknown): value is StoredTransaction {
  if (typeof value !== "object" || value === null) return false;

  const transaction = value as Record<string, unknown>;
  return (
    typeof transaction.id === "string" &&
    typeof transaction.title === "string" &&
    typeof transaction.merchant === "string" &&
    typeof transaction.amount === "number" &&
    Number.isFinite(transaction.amount) &&
    typeof transaction.category === "string" &&
    (transaction.kind === "INCOME" || transaction.kind === "EXPENSE") &&
    typeof transaction.date === "string" &&
    !Number.isNaN(new Date(transaction.date).getTime()) &&
    (transaction.createdAt === undefined ||
      (typeof transaction.createdAt === "string" &&
        !Number.isNaN(new Date(transaction.createdAt).getTime()))) &&
    typeof transaction.note === "string"
  );
}

function readTransactions(): Transaction[] {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error("Saved transactions are invalid. Clear this app's browser storage to continue.");
  }

  if (!Array.isArray(parsed) || !parsed.every(isTransaction)) {
    throw new Error("Saved transactions are invalid. Clear this app's browser storage to continue.");
  }

  return parsed.map((transaction) => ({
    ...transaction,
    createdAt: transaction.createdAt ?? transaction.date,
  }));
}

function writeTransactions(transactions: Transaction[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function normalizeInput(input: TransactionInput): TransactionInput {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("Amount must be greater than zero.");
  }
  if (input.kind !== "INCOME" && input.kind !== "EXPENSE") {
    throw new Error("Transaction type must be INCOME or EXPENSE.");
  }
  const date = new Date(input.date);
  if (Number.isNaN(date.getTime())) throw new Error("Please provide a valid date.");

  return { ...input, date: date.toISOString(), note: input.note ?? "" };
}

const rootValue = {
  transactions: () =>
    readTransactions()
      .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime()),
  summary: () => {
    const transactions = readTransactions();
    const income = transactions
      .filter((transaction) => transaction.kind === "INCOME")
      .reduce((total, transaction) => total + transaction.amount, 0);
    const expenses = transactions
      .filter((transaction) => transaction.kind === "EXPENSE")
      .reduce((total, transaction) => total + transaction.amount, 0);

    return {
      balance: income - expenses,
      income,
      expenses,
      savingsRate: income === 0 ? 0 : (income - expenses) / income,
    };
  },
  createTransaction: ({
    input,
  }: {
    input: TransactionInput;
  }) => {
    const transaction: Transaction = {
      ...normalizeInput(input),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    writeTransactions([...readTransactions(), transaction]);
    return transaction;
  },
  updateTransaction: ({
    input,
  }: {
    input: TransactionInput & { id: string };
  }) => {
    const transactions = readTransactions();
    const index = transactions.findIndex((transaction) => transaction.id === input.id);
    if (index === -1) throw new Error("Transaction not found.");

    const updatedTransaction: Transaction = {
      ...normalizeInput(input),
      id: input.id,
      createdAt: transactions[index].createdAt,
    };
    transactions[index] = updatedTransaction;
    writeTransactions(transactions);
    return updatedTransaction;
  },
  deleteTransaction: ({ id }: { id: string }) => {
    const transactions = readTransactions();
    const remaining = transactions.filter((transaction) => transaction.id !== id);
    if (remaining.length === transactions.length) {
      throw new Error("Transaction not found.");
    }
    writeTransactions(remaining);
    return true;
  },
};

export async function executeLocalGraphQL<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const result = await graphql({
    schema,
    source: query,
    rootValue,
    variableValues: variables,
  });

  if (result.errors?.length) throw new Error(result.errors[0].message);
  if (!result.data) throw new Error("The GraphQL operation returned an empty response.");
  return result.data as T;
}
