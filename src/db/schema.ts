import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  json,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { SystemUpdateItem } from "@/lib/system-update-content";

export const transactionTypeEnum = pgEnum("transaction_type", [
  "deposit", // depósito
  "expense", // despesa
  "investment", // investimento
]);

export const transactionCategoryEnum = pgEnum("transaction_category", [
  "tax", // imposto
  "project", // projeto
  "housing", // habitação
  "transportation", // transporte
  "food", // alimentação
  "entertainment", // entretenimento
  "health", // saúde
  "utility", // utilidade
  "salary", // salário
  "education", // educação
  "travel", // viagem
  "insurance", // seguro
  "subscription", // assinatura
  "pets", // pets
  "car", // carro
  "clothing", // roupas
  "other", // outros
  "investment", // investimento
]);

export const transactionPaymentMethodEnum = pgEnum(
  "transaction_payment_method",
  [
    "credit_card", // cartão de crédito
    "debit_card", // cartão de débito
    "bank_transfer", // transferência bancária
    "bank_slip", // boleto bancário
    "cash", // dinheiro
    "pix", // pix
    "other", // outros
  ],
);

export const installmentTypeEnum = pgEnum("installment_type", [
  "single", // única
  "installment", // parcelada
]);

export const recurringAccountTypeEnum = pgEnum("recurring_account_type", [
  "payable", // conta a pagar
  "receivable", // conta a receber
  "investment", // investimento
]);

export const personTypeEnum = pgEnum("person_type", [
  "individual", // pessoa física
  "company", // pessoa jurídica
]);

export const personCategoryEnum = pgEnum("person_category", [
  "customer", // cliente
  "supplier", // fornecedor
]);

export const personSexEnum = pgEnum("person_sex", [
  "male", // masculino
  "female", // feminino
]);

export const enrollmentStatusEnum = pgEnum("enrollment_status", [
  "enrolled",
  "late",
  "cancelled",
]);

export const statusEnum = pgEnum("status", [
  "active", // ativo
  "inactive", // inativo
]);

export const salePaymentMethodEnum = pgEnum("sale_payment_method", [
  "pix",
  "credit_card", // cartão de crédito
  "debit_card", // cartão de débito
  "bank_slip", // boleto bancário
  "crediary", // crediário
]);

export const saleStatusEnum = pgEnum("sale_status", [
  "pending", // aguardando pagamento (crediário)
  "partially_paid", // parcialmente pago (crediário)
  "paid", // pago
]);

export const stockItemCategoryEnum = pgEnum("stock_item_category", [
  "egg_tray", // bandeja de ovos (item do sistema)
  "feed", // ração
  "packaging", // embalagem (bandeja vazia, filme, rótulo)
  "other", // outros
]);

export const stockMovementSourceEnum = pgEnum("stock_movement_source", [
  "initial", // saldo inicial do cadastro
  "purchase", // entrada / compra
  "sale", // venda
  "production", // acompanhamento de produção
  "adjustment", // ajuste manual
]);

/* -------------------------------------------------------------------------- */
/*                                Transactions                                */
/* -------------------------------------------------------------------------- */

export const transactionsTable = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  type: transactionTypeEnum("type").notNull(),
  amountInCents: integer("amount_in_cents").notNull(),
  category: transactionCategoryEnum("category").notNull(),
  paymentMethod: transactionPaymentMethodEnum("payment_method").notNull(),
  issueDate: timestamp("date").notNull(), // data de emissão
  dueDate: timestamp("due_date").notNull(), // data do vencimento

  installmentType: installmentTypeEnum("installment_type")
    .default("single")
    .notNull(), // tipo de parcelamento
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),

  userId: text("user_id")
    .notNull()
    .references(() => userTable.id, { onDelete: "cascade" }),

  bankAccountId: uuid("bank_account_id").references(
    () => bankAccountsTable.id,
    {
      onDelete: "set null",
    },
  ),
});

export const transactionRelations = relations(
  transactionsTable,
  ({ one, many }) => ({
    // uma transação pertence a um usuário
    user: one(userTable, {
      fields: [transactionsTable.userId],
      references: [userTable.id],
    }),

    // uma transação pode ter uma conta bancária
    bankAccount: one(bankAccountsTable, {
      fields: [transactionsTable.bankAccountId],
      references: [bankAccountsTable.id],
    }),

    // uma transação pode ter várias parcelas
    installments: many(transactionInstallmentsTable),
  }),
);

/* -------------------------------------------------------------------------- */
/*                        Transactions Installments                           */
/* -------------------------------------------------------------------------- */

export const transactionInstallmentsTable = pgTable(
  "transaction_installments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    installmentNumber: integer("installment_number").notNull(), // número da parcela
    dueDate: timestamp("due_date").notNull(), // data de vencimento
    amountInCents: integer("amount_in_cents").notNull(), // valor da parcela
    isPaid: boolean("is_paid").default(false).notNull(), // se a parcela foi lançada
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date()),

    // Chave estrangeira para a transação
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => transactionsTable.id, { onDelete: "cascade" }),
  },
);

export const transactionInstallmentsRelations = relations(
  transactionInstallmentsTable,
  ({ one }) => ({
    // uma parcela pertence a uma transação
    transaction: one(transactionsTable, {
      fields: [transactionInstallmentsTable.transactionId],
      references: [transactionsTable.id],
    }),
  }),
);

/* -------------------------------------------------------------------------- */
/*                            Recurring Accounts                              */
/* -------------------------------------------------------------------------- */

export const recurringAccountsTable = pgTable(
  "recurring_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    amountInCents: integer("amount_in_cents").notNull(),
    type: recurringAccountTypeEnum("type").default("payable").notNull(),
    category: transactionCategoryEnum("category").default("other").notNull(),
    paymentMethod: transactionPaymentMethodEnum("payment_method")
      .default("other")
      .notNull(),
    dueDate: timestamp("due_date").notNull(), // data do vencimento
    isPaid: boolean("is_paid").default(false).notNull(), // se a conta foi paga
    paymentDate: timestamp("payment_date"), // data do pagamento
    // Recorrência: a conta "mestre" tem isRecurring=true e recurrenceMasterId=null.
    // As ocorrências mensais geradas têm isRecurring=false e recurrenceMasterId=<id da mestre>.
    isRecurring: boolean("is_recurring").default(false).notNull(),
    recurrenceMasterId: uuid("recurrence_master_id"),
    // Primeiro dia do mês da competência (derivado do dueDate). Usado para evitar duplicações.
    referenceMonth: date("reference_month", { mode: "date" }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date()),

    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),

    bankAccountId: uuid("bank_account_id").references(
      () => bankAccountsTable.id,
      {
        onDelete: "set null",
      },
    ),
  },
  (table) => ({
    recurrenceMonthUnique: uniqueIndex(
      "recurring_accounts_recurrence_master_month_unique",
    ).on(table.recurrenceMasterId, table.referenceMonth),
  }),
);

export const recurringAccountsRelations = relations(
  recurringAccountsTable,
  ({ one }) => ({
    user: one(userTable, {
      fields: [recurringAccountsTable.userId],
      references: [userTable.id],
    }),

    bankAccount: one(bankAccountsTable, {
      fields: [recurringAccountsTable.bankAccountId],
      references: [bankAccountsTable.id],
    }),
  }),
);

/* -------------------------------------------------------------------------- */
/*                                   People                                   */
/* -------------------------------------------------------------------------- */

export const peopleTable = pgTable("people", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nickname: text("nickname"),
  category: personCategoryEnum("category").notNull(), // cliente ou fornecedor
  type: personTypeEnum("type").notNull(), // pessoa física ou jurídica
  sex: personSexEnum("sex").default("male"), // sexo
  isPcd: boolean("is_pcd").default(false), // pessoa com deficiência
  birthDate: timestamp("birth_date"), // data de nascimento
  rg: text("rg"), // RG
  stateRegistration: text("state_registration"), // inscrição estadual
  email: text("email"),
  phone: text("phone"), // contato/telefone fixo
  mobile: text("mobile"), // celular
  cpf: text("cpf"), // CPF (pessoa física)
  cnpj: text("cnpj"), // CNPJ (pessoa jurídica)
  status: statusEnum("status").default("active").notNull(),
  enrollmentStatus: enrollmentStatusEnum("enrollment_status")
    .default("enrolled")
    .notNull(),
  observation: text("observation"), // observação com limite de 2000 caracteres
  needsGuardian: boolean("needs_guardian").default(false).notNull(),
  guardianPersonId: uuid("guardian_person_id"),

  // Endereço
  zipCode: text("zip_code"), // CEP
  state: text("state"), // Estado
  city: text("city"), // Cidade
  street: text("street"), // Logradouro
  number: text("number"), // Número
  complement: text("complement"), // Complemento
  neighborhood: text("neighborhood"), // Bairro
  reference: text("reference"), // Referência
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* -------------------------------------------------------------------------- */
/*                                    Roles                                   */
/* -------------------------------------------------------------------------- */

export const rolesTable = pgTable("roles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* -------------------------------------------------------------------------- */
/*                               Bank Accounts                                */
/* -------------------------------------------------------------------------- */

export const bankAccountsTable = pgTable("bank_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#3b82f6"),
  dueDay: integer("due_day"), // dia do mês de vencimento (1-28)
  currentBalanceInCents: integer("current_balance_in_cents")
    .notNull()
    .default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),

  userId: text("user_id")
    .notNull()
    .references(() => userTable.id, { onDelete: "cascade" }),
});

export const bankAccountsRelations = relations(
  bankAccountsTable,
  ({ one }) => ({
    // uma conta bancária pertence a um usuário
    user: one(userTable, {
      fields: [bankAccountsTable.userId],
      references: [userTable.id],
    }),
  }),
);

/* -------------------------------------------------------------------------- */
/*                               System Updates                               */
/* -------------------------------------------------------------------------- */

export const systemUpdatesTable = pgTable("system_updates", {
  id: uuid("id").primaryKey().defaultRandom(),
  version: text("version").notNull(),
  // Itens do modal de novidades: ícone (nome da lista fechada) + texto
  description: json("description").$type<SystemUpdateItem[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* -------------------------------------------------------------------------- */
/*                             Egg Production                                 */
/* -------------------------------------------------------------------------- */

export const eggProductionTable = pgTable(
  "egg_production",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    date: date("date", { mode: "date" }).notNull(),
    traysProduced: integer("trays_produced").notNull().default(0),
    eggsLeftover: integer("eggs_leftover").notNull().default(0),
    crackedEggs: integer("cracked_eggs").notNull().default(0),
    // Total do dia; a divisão por galpão fica em dead_birds_by_warehouse
    deadBirds: integer("dead_birds").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    dateUnique: uniqueIndex("egg_production_date_unique").on(table.date),
  }),
);

/* -------------------------------------------------------------------------- */
/*                                 Warehouses                                 */
/* -------------------------------------------------------------------------- */

export const warehousesTable = pgTable("warehouses", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdBy: text("created_by").references(() => userTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const warehousesRelations = relations(
  warehousesTable,
  ({ one, many }) => ({
    creator: one(userTable, {
      fields: [warehousesTable.createdBy],
      references: [userTable.id],
    }),
    batches: many(birdBatchesTable),
    deadBirds: many(deadBirdsByWarehouseTable),
  }),
);

/* -------------------------------------------------------------------------- */
/*                          Dead Birds by Warehouse                           */
/* -------------------------------------------------------------------------- */

// Aves mortas do dia por galpão. O total do dia continua em
// egg_production.dead_birds (soma destes registros), usado por dashboard e resumos.
export const deadBirdsByWarehouseTable = pgTable(
  "dead_birds_by_warehouse",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    date: date("date", { mode: "date" }).notNull(),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    dateWarehouseUnique: uniqueIndex(
      "dead_birds_by_warehouse_date_warehouse_unique",
    ).on(table.date, table.warehouseId),
  }),
);

export const deadBirdsByWarehouseRelations = relations(
  deadBirdsByWarehouseTable,
  ({ one }) => ({
    warehouse: one(warehousesTable, {
      fields: [deadBirdsByWarehouseTable.warehouseId],
      references: [warehousesTable.id],
    }),
  }),
);

/* -------------------------------------------------------------------------- */
/*                               Bird Batches                                 */
/* -------------------------------------------------------------------------- */

export const birdBatchesTable = pgTable("bird_batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull(),
  intakeDate: date("intake_date", { mode: "date" }).notNull(),
  ageAtIntakeMonths: integer("age_at_intake_months").notNull(),
  warehouseId: uuid("warehouse_id")
    .notNull()
    .references(() => warehousesTable.id, { onDelete: "cascade" }),
  createdBy: text("created_by").references(() => userTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const birdBatchesRelations = relations(birdBatchesTable, ({ one }) => ({
  warehouse: one(warehousesTable, {
    fields: [birdBatchesTable.warehouseId],
    references: [warehousesTable.id],
  }),
  creator: one(userTable, {
    fields: [birdBatchesTable.createdBy],
    references: [userTable.id],
  }),
}));

/* -------------------------------------------------------------------------- */
/*                                   Sales                                    */
/* -------------------------------------------------------------------------- */

export const salesTable = pgTable("sales", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoiceNumber: integer("invoice_number").notNull(),
  date: date("date", { mode: "date" }).notNull(),
  traysSold: integer("trays_sold").notNull(),
  pricePerTrayInCents: integer("price_per_tray_in_cents").notNull(),
  totalAmountInCents: integer("total_amount_in_cents").notNull(),
  paymentMethod: salePaymentMethodEnum("payment_method").notNull(),
  status: saleStatusEnum("status").default("paid").notNull(),
  notes: text("notes"),

  customerId: uuid("customer_id").references(() => peopleTable.id, {
    onDelete: "set null",
  }),
  bankAccountId: uuid("bank_account_id").references(
    () => bankAccountsTable.id,
    { onDelete: "set null" },
  ),
  createdBy: text("created_by").references(() => userTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const salesRelations = relations(salesTable, ({ one, many }) => ({
  customer: one(peopleTable, {
    fields: [salesTable.customerId],
    references: [peopleTable.id],
  }),
  bankAccount: one(bankAccountsTable, {
    fields: [salesTable.bankAccountId],
    references: [bankAccountsTable.id],
  }),
  creator: one(userTable, {
    fields: [salesTable.createdBy],
    references: [userTable.id],
  }),
  payments: many(salePaymentsTable),
  stockMovements: many(stockMovementsTable),
}));

/* -------------------------------------------------------------------------- */
/*                              Sale Payments                                 */
/* -------------------------------------------------------------------------- */

export const salePaymentsTable = pgTable("sale_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  amountInCents: integer("amount_in_cents").notNull(),
  paymentDate: date("payment_date", { mode: "date" }).notNull(),
  paymentMethod: salePaymentMethodEnum("payment_method").notNull(),
  notes: text("notes"),

  saleId: uuid("sale_id")
    .notNull()
    .references(() => salesTable.id, { onDelete: "cascade" }),
  bankAccountId: uuid("bank_account_id").references(
    () => bankAccountsTable.id,
    { onDelete: "set null" },
  ),
  createdBy: text("created_by").references(() => userTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const salePaymentsRelations = relations(
  salePaymentsTable,
  ({ one }) => ({
    sale: one(salesTable, {
      fields: [salePaymentsTable.saleId],
      references: [salesTable.id],
    }),
    bankAccount: one(bankAccountsTable, {
      fields: [salePaymentsTable.bankAccountId],
      references: [bankAccountsTable.id],
    }),
    creator: one(userTable, {
      fields: [salePaymentsTable.createdBy],
      references: [userTable.id],
    }),
  }),
);

/* -------------------------------------------------------------------------- */
/*                                   Stock                                    */
/* -------------------------------------------------------------------------- */

// Itens do estoque global. O saldo não fica gravado aqui: é a soma de
// stock_movements.quantity do item (única fonte de verdade).
export const stockItemsTable = pgTable("stock_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  unit: text("unit").notNull(), // saco, unidade, rolo, bandeja...
  category: stockItemCategoryEnum("category").notNull().default("other"),
  // Vira uma coluna de consumo diário no Acompanhamento
  usedInProduction: boolean("used_in_production").notNull().default(false),
  // Custo médio ponderado das entradas
  unitCostInCents: integer("unit_cost_in_cents"),
  // Itens criados pelo sistema (ex.: "egg_trays"); não podem ser excluídos
  systemKey: text("system_key").unique(),
  createdBy: text("created_by").references(() => userTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const stockItemsRelations = relations(
  stockItemsTable,
  ({ one, many }) => ({
    creator: one(userTable, {
      fields: [stockItemsTable.createdBy],
      references: [userTable.id],
    }),
    movements: many(stockMovementsTable),
    productionUsage: many(productionItemUsageTable),
  }),
);

// Consumo diário de itens do estoque lançado no Acompanhamento
export const productionItemUsageTable = pgTable(
  "production_item_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    date: date("date", { mode: "date" }).notNull(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => stockItemsTable.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    dateItemUnique: uniqueIndex("production_item_usage_date_item_unique").on(
      table.date,
      table.itemId,
    ),
  }),
);

export const productionItemUsageRelations = relations(
  productionItemUsageTable,
  ({ one }) => ({
    item: one(stockItemsTable, {
      fields: [productionItemUsageTable.itemId],
      references: [stockItemsTable.id],
    }),
  }),
);

// Histórico de entradas e saídas. quantity: positivo = entrada, negativo = saída.
// Movimentos de venda e produção apontam para a origem e somem junto com ela.
export const stockMovementsTable = pgTable("stock_movements", {
  id: uuid("id").primaryKey().defaultRandom(),
  itemId: uuid("item_id")
    .notNull()
    .references(() => stockItemsTable.id, { onDelete: "cascade" }),
  date: date("date", { mode: "date" }).notNull(),
  quantity: integer("quantity").notNull(),
  unitCostInCents: integer("unit_cost_in_cents"),
  source: stockMovementSourceEnum("source").notNull(),
  reason: text("reason"),

  saleId: uuid("sale_id").references(() => salesTable.id, {
    onDelete: "cascade",
  }),
  eggProductionId: uuid("egg_production_id")
    .unique()
    .references(() => eggProductionTable.id, { onDelete: "cascade" }),
  productionUsageId: uuid("production_usage_id")
    .unique()
    .references(() => productionItemUsageTable.id, { onDelete: "cascade" }),

  createdBy: text("created_by").references(() => userTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stockMovementsRelations = relations(
  stockMovementsTable,
  ({ one }) => ({
    item: one(stockItemsTable, {
      fields: [stockMovementsTable.itemId],
      references: [stockItemsTable.id],
    }),
    sale: one(salesTable, {
      fields: [stockMovementsTable.saleId],
      references: [salesTable.id],
    }),
    creator: one(userTable, {
      fields: [stockMovementsTable.createdBy],
      references: [userTable.id],
    }),
  }),
);

/* -------------------------------------------------------------------------- */
/*                             Better Auth                                    */
/* -------------------------------------------------------------------------- */

export const userTable = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified")
    .$defaultFn(() => false)
    .notNull(),
  image: text("image"),
  roleId: uuid("role_id").references(() => rolesTable.id, {
    onDelete: "set null",
  }),
  // Último "Continuar" no modal de novidades; nulo = nunca dispensou
  lastSeenSystemUpdateAt: timestamp("last_seen_system_update_at"),
  createdAt: timestamp("created_at")
    .$defaultFn(() => /* @__PURE__ */ new Date())
    .notNull(),
  updatedAt: timestamp("updated_at")
    .$defaultFn(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const sessionTable = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => userTable.id, { onDelete: "cascade" }),
});

export const accountTable = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => userTable.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verificationTable = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").$defaultFn(
    () => /* @__PURE__ */ new Date(),
  ),
  updatedAt: timestamp("updated_at").$defaultFn(
    () => /* @__PURE__ */ new Date(),
  ),
});

export const userRelations = relations(userTable, ({ one, many }) => ({
  transactions: many(transactionsTable),
  recurringAccounts: many(recurringAccountsTable),
  bankAccounts: many(bankAccountsTable),
  warehouses: many(warehousesTable),
  birdBatches: many(birdBatchesTable),
  sales: many(salesTable),
  salePayments: many(salePaymentsTable),
  stockItems: many(stockItemsTable),
  stockMovements: many(stockMovementsTable),
  role: one(rolesTable, {
    fields: [userTable.roleId],
    references: [rolesTable.id],
  }),
}));
