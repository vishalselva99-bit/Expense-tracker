import { graphql } from "graphql";
import { NextResponse } from "next/server";
import { schema } from "@/lib/graphql-schema";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const rootValue = {
  transactions: async () => {
    const transactions = await prisma.transaction.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });
    return transactions.map((transaction) => ({
      ...transaction,
      date: transaction.date.toISOString(),
      createdAt: transaction.createdAt.toISOString(),
    }));
  },
  summary: async () => {
    const [income, expenses] = await Promise.all([
      prisma.transaction.aggregate({
        where: { kind: "INCOME" },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { kind: "EXPENSE" },
        _sum: { amount: true },
      }),
    ]);
    const totalIncome = income._sum.amount ?? 0;
    const totalExpenses = expenses._sum.amount ?? 0;
    return {
      balance: totalIncome - totalExpenses,
      income: totalIncome,
      expenses: totalExpenses,
      savingsRate: totalIncome === 0 ? 0 : (totalIncome - totalExpenses) / totalIncome,
    };
  },
  createTransaction: async ({
    input,
  }: {
    input: {
      title: string;
      merchant: string;
      amount: number;
      category: string;
      kind: string;
      date: string;
      note?: string | null;
    };
  }) => {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error("Amount must be greater than zero.");
    }
    if (input.kind !== "INCOME" && input.kind !== "EXPENSE") {
      throw new Error("Transaction type must be INCOME or EXPENSE.");
    }
    const date = new Date(input.date);
    if (Number.isNaN(date.getTime())) throw new Error("Please provide a valid date.");

    const transaction = await prisma.transaction.create({
      data: { ...input, date, note: input.note ?? "" },
    });
    return {
      ...transaction,
      date: transaction.date.toISOString(),
      createdAt: transaction.createdAt.toISOString(),
    };
  },
  updateTransaction: async ({
    input,
  }: {
    input: {
      id: string;
      title: string;
      merchant: string;
      amount: number;
      category: string;
      kind: string;
      date: string;
      note?: string | null;
    };
  }) => {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error("Amount must be greater than zero.");
    }
    if (input.kind !== "INCOME" && input.kind !== "EXPENSE") {
      throw new Error("Transaction type must be INCOME or EXPENSE.");
    }
    const date = new Date(input.date);
    if (Number.isNaN(date.getTime())) throw new Error("Please provide a valid date.");

    const transaction = await prisma.transaction.update({
      where: { id: input.id },
      data: {
        title: input.title,
        merchant: input.merchant,
        amount: input.amount,
        category: input.category,
        kind: input.kind,
        date,
        note: input.note ?? "",
      },
    });
    return {
      ...transaction,
      date: transaction.date.toISOString(),
      createdAt: transaction.createdAt.toISOString(),
    };
  },
  deleteTransaction: async ({ id }: { id: string }) => {
    await prisma.transaction.delete({ where: { id } });
    return true;
  },
};

export async function POST(request: Request) {
  const body = (await request.json()) as {
    query?: string;
    variables?: Record<string, unknown>;
    operationName?: string;
  };

  if (!body.query) {
    return NextResponse.json({ errors: [{ message: "A GraphQL query is required." }] }, { status: 400 });
  }

  const result = await graphql({
    schema,
    source: body.query,
    rootValue,
    variableValues: body.variables,
    operationName: body.operationName,
  });

  return NextResponse.json(result);
}
