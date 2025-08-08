import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table for bartenders and managers
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  fullName: text("full_name").notNull(),
  nickname: text("nickname"),
  pinHash: text("pin_hash").notNull(),
  role: text("role", { enum: ["bartender", "manager"] }).notNull().default("bartender"),
  venueId: uuid("venue_id").references(() => venues.id),
  avatarUrl: text("avatar_url"),
  dateOfBirth: text("date_of_birth"), // YYYY-MM-DD format
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Venues/locations table
export const venues = pgTable("venues", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Recipe categories
export const recipeCategories = pgTable("recipe_categories", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  imageUrl: text("image_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

// Recipes/cocktails
export const recipes = pgTable("recipes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  categoryId: uuid("category_id").references(() => recipeCategories.id),
  imageUrl: text("image_url"),
  description: text("description"),
  instructions: jsonb("instructions").$type<string[]>(),
  ingredients: jsonb("ingredients").$type<Array<{ name: string; amount: string; productId?: string }>>(),
  venueType: text("venue_type", { enum: ["all", "specific"] }).notNull().default("all"),
  venueIds: jsonb("venue_ids").$type<string[]>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Product categories
export const productCategories = pgTable("product_categories", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

// Products
export const products = pgTable("products", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  categoryId: uuid("category_id").references(() => productCategories.id),
  unit: text("unit").notNull().default("ml"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Product inventory by venue
export const productInventory = pgTable("product_inventory", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").references(() => products.id),
  venueId: uuid("venue_id").references(() => venues.id),
  currentStock: integer("current_stock").notNull().default(0),
  isAvailable: boolean("is_available").notNull().default(true),
  lastUpdated: timestamp("last_updated").notNull().default(sql`now()`),
});

// Product movements (arrivals/write-offs)
export const productMovements = pgTable("product_movements", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").references(() => products.id),
  venueId: uuid("venue_id").references(() => venues.id),
  userId: uuid("user_id").references(() => users.id),
  type: text("type", { enum: ["arrival", "writeoff"] }).notNull(),
  quantity: integer("quantity").notNull(),
  reason: text("reason"),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Work schedules
export const schedules = pgTable("schedules", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id),
  venueId: uuid("venue_id").references(() => venues.id),
  date: text("date").notNull(), // YYYY-MM-DD format
  shiftType: text("shift_type", { enum: ["work", "off", "requested_off", "half_shift", "custom"] }).notNull(),
  startTime: text("start_time"),
  endTime: text("end_time"),
  isApproved: boolean("is_approved").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
}, (table) => ({
  userDateUnique: sql`UNIQUE (${table.userId}, ${table.date})`
}));

// Notifications
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type", { enum: ["schedule", "stoplist", "general"] }).notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  venue: one(venues, { fields: [users.venueId], references: [venues.id] }),
  schedules: many(schedules),
  movements: many(productMovements),
  notifications: many(notifications),
}));

export const venuesRelations = relations(venues, ({ many }) => ({
  users: many(users),
  inventory: many(productInventory),
  movements: many(productMovements),
  schedules: many(schedules),
}));

export const recipeCategoriesRelations = relations(recipeCategories, ({ many }) => ({
  recipes: many(recipes),
}));

export const recipesRelations = relations(recipes, ({ one }) => ({
  category: one(recipeCategories, { fields: [recipes.categoryId], references: [recipeCategories.id] }),
}));

export const productCategoriesRelations = relations(productCategories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(productCategories, { fields: [products.categoryId], references: [productCategories.id] }),
  inventory: many(productInventory),
  movements: many(productMovements),
}));

export const productInventoryRelations = relations(productInventory, ({ one }) => ({
  product: one(products, { fields: [productInventory.productId], references: [products.id] }),
  venue: one(venues, { fields: [productInventory.venueId], references: [venues.id] }),
}));

export const productMovementsRelations = relations(productMovements, ({ one }) => ({
  product: one(products, { fields: [productMovements.productId], references: [products.id] }),
  venue: one(venues, { fields: [productMovements.venueId], references: [venues.id] }),
  user: one(users, { fields: [productMovements.userId], references: [users.id] }),
}));

export const schedulesRelations = relations(schedules, ({ one }) => ({
  user: one(users, { fields: [schedules.userId], references: [users.id] }),
  venue: one(venues, { fields: [schedules.venueId], references: [venues.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertVenueSchema = createInsertSchema(venues).omit({ id: true, createdAt: true });
export const insertRecipeCategorySchema = createInsertSchema(recipeCategories).omit({ id: true });
export const insertRecipeSchema = createInsertSchema(recipes).omit({ id: true, createdAt: true });
export const insertProductCategorySchema = createInsertSchema(productCategories).omit({ id: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertProductInventorySchema = createInsertSchema(productInventory).omit({ id: true, lastUpdated: true });
export const insertProductMovementSchema = createInsertSchema(productMovements).omit({ id: true, createdAt: true });
export const insertScheduleSchema = createInsertSchema(schedules).omit({ id: true, createdAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Venue = typeof venues.$inferSelect;
export type InsertVenue = z.infer<typeof insertVenueSchema>;
export type RecipeCategory = typeof recipeCategories.$inferSelect;
export type InsertRecipeCategory = z.infer<typeof insertRecipeCategorySchema>;
export type Recipe = typeof recipes.$inferSelect;
export type InsertRecipe = z.infer<typeof insertRecipeSchema>;
export type ProductCategory = typeof productCategories.$inferSelect;
export type InsertProductCategory = z.infer<typeof insertProductCategorySchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type ProductInventory = typeof productInventory.$inferSelect;
export type InsertProductInventory = z.infer<typeof insertProductInventorySchema>;
export type ProductMovement = typeof productMovements.$inferSelect;
export type InsertProductMovement = z.infer<typeof insertProductMovementSchema>;
export type Schedule = typeof schedules.$inferSelect;
export type InsertSchedule = z.infer<typeof insertScheduleSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
