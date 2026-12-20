import { buildSchema } from "graphql";

export const schema = buildSchema(`
  type Transaction {
    id: ID!
    title: String!
    merchant: String!
    amount: Float!
    category: String!
    kind: String!
    date: String!
    createdAt: String!
    note: String!
  }

  type Summary {
    balance: Float!
    income: Float!
    expenses: Float!
    savingsRate: Float!
  }

  input CreateTransactionInput {
    title: String!
    merchant: String!
    amount: Float!
    category: String!
    kind: String!
    date: String!
    note: String
  }

  input UpdateTransactionInput {
    id: ID!
    title: String!
    merchant: String!
    amount: Float!
    category: String!
    kind: String!
    date: String!
    note: String
  }

  type Query {
    transactions: [Transaction!]!
    summary: Summary!
  }

  type Mutation {
    createTransaction(input: CreateTransactionInput!): Transaction!
    updateTransaction(input: UpdateTransactionInput!): Transaction!
    deleteTransaction(id: ID!): Boolean!
  }
`);
