import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.transaction.count()) > 0) return;

  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const day = (month: Date, offset: number) =>
    new Date(month.getFullYear(), month.getMonth(), Math.min(offset, 27), 12);

  await prisma.transaction.createMany({
    data: [
      { title: "Monthly salary", merchant: "Acme Studio", amount: 4800, category: "Income", kind: "INCOME", date: day(thisMonth, 1), note: "Paycheck" },
      { title: "Apartment rent", merchant: "Westside Properties", amount: 1450, category: "Housing", kind: "EXPENSE", date: day(thisMonth, 2), note: "" },
      { title: "Weekly groceries", merchant: "Whole Foods Market", amount: 86.42, category: "Food & dining", kind: "EXPENSE", date: day(thisMonth, 5), note: "" },
      { title: "Coffee with Sam", merchant: "Blue Bottle Coffee", amount: 12.5, category: "Food & dining", kind: "EXPENSE", date: day(thisMonth, 7), note: "" },
      { title: "Electricity bill", merchant: "City Power", amount: 74.2, category: "Utilities", kind: "EXPENSE", date: day(thisMonth, 9), note: "" },
      { title: "Freelance project", merchant: "Northstar Co.", amount: 650, category: "Income", kind: "INCOME", date: day(thisMonth, 11), note: "Brand design" },
      { title: "Monthly subscription", merchant: "Spotify", amount: 10.99, category: "Subscriptions", kind: "EXPENSE", date: day(thisMonth, 13), note: "" },
      { title: "Dinner out", merchant: "Lilia", amount: 68, category: "Food & dining", kind: "EXPENSE", date: day(thisMonth, 15), note: "" },
      { title: "Train pass", merchant: "MTA", amount: 127, category: "Transport", kind: "EXPENSE", date: day(thisMonth, 17), note: "" },
      { title: "Monthly salary", merchant: "Acme Studio", amount: 4800, category: "Income", kind: "INCOME", date: day(lastMonth, 1), note: "Paycheck" },
      { title: "Apartment rent", merchant: "Westside Properties", amount: 1450, category: "Housing", kind: "EXPENSE", date: day(lastMonth, 2), note: "" },
      { title: "Groceries", merchant: "Trader Joe's", amount: 112.36, category: "Food & dining", kind: "EXPENSE", date: day(lastMonth, 8), note: "" },
      { title: "Freelance project", merchant: "Northstar Co.", amount: 420, category: "Income", kind: "INCOME", date: day(lastMonth, 15), note: "Consulting" },
      { title: "Internet bill", merchant: "Verizon", amount: 65, category: "Utilities", kind: "EXPENSE", date: day(lastMonth, 20), note: "" },
    ],
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
