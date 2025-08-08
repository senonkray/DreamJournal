import { 
  users, venues, recipeCategories, recipes, productCategories, products, 
  productInventory, productMovements, schedules, notifications,
  type User, type InsertUser, type Venue, type InsertVenue, 
  type RecipeCategory, type InsertRecipeCategory, type Recipe, type InsertRecipe,
  type ProductCategory, type InsertProductCategory, type Product, type InsertProduct,
  type ProductInventory, type InsertProductInventory, type ProductMovement, type InsertProductMovement,
  type Schedule, type InsertSchedule, type Notification, type InsertNotification
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPin(pin: string): Promise<User | undefined>;
  getUsersByVenue(venueId: string): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Venues
  getVenues(): Promise<Venue[]>;
  getVenue(id: string): Promise<Venue | undefined>;
  createVenue(venue: InsertVenue): Promise<Venue>;

  // Recipe categories and recipes
  getRecipeCategories(): Promise<RecipeCategory[]>;
  createRecipeCategory(category: InsertRecipeCategory): Promise<RecipeCategory>;
  updateRecipeCategory(id: string, updates: Partial<InsertRecipeCategory>): Promise<RecipeCategory | undefined>;
  deleteRecipeCategory(id: string): Promise<boolean>;
  getRecipesByCategory(categoryId: string): Promise<Recipe[]>;
  getRecipesForVenue(venueId: string): Promise<Recipe[]>;
  getRecipe(id: string): Promise<Recipe | undefined>;
  createRecipe(recipe: InsertRecipe): Promise<Recipe>;
  updateRecipe(id: string, updates: Partial<InsertRecipe>): Promise<Recipe | undefined>;

  // Product categories and products
  getProductCategories(): Promise<ProductCategory[]>;
  createProductCategory(category: InsertProductCategory): Promise<ProductCategory>;
  updateProductCategory(id: string, updates: Partial<InsertProductCategory>): Promise<ProductCategory | undefined>;
  deleteProductCategory(id: string): Promise<boolean>;
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  
  // Product inventory
  getProductInventoryByVenue(venueId: string): Promise<(ProductInventory & { product: Product; category: ProductCategory })[]>;
  updateProductInventory(productId: string, venueId: string, updates: Partial<InsertProductInventory>): Promise<ProductInventory | undefined>;
  
  // Product movements
  createProductMovement(movement: InsertProductMovement): Promise<ProductMovement>;
  getProductMovements(venueId: string, limit?: number): Promise<(ProductMovement & { product: Product; user: User })[]>;

  // Schedules
  getSchedulesByUser(userId: string, month: string): Promise<Schedule[]>;
  getSchedulesByVenue(venueId: string, month: string): Promise<(Schedule & { user: User })[]>;
  createSchedule(schedule: InsertSchedule): Promise<Schedule>;
  updateSchedule(id: string, updates: Partial<InsertSchedule>): Promise<Schedule | undefined>;

  // Notifications
  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByPin(pin: string): Promise<User | undefined> {
    // Since we need to check the hash, we get all users and compare
    const allUsers = await db.select().from(users);
    const bcrypt = await import('bcrypt');
    
    for (const user of allUsers) {
      if (await bcrypt.compare(pin, user.pinHash)) {
        return user;
      }
    }
    
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    // Ensure we have something to update
    if (Object.keys(updates).length === 0) {
      throw new Error("No values to set");
    }
    
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async getUsersByVenue(venueId: string): Promise<User[]> {
    return await db.select().from(users)
      .where(and(
        eq(users.venueId, venueId),
        eq(users.isActive, true)
      ))
      .orderBy(asc(users.fullName));
  }

  async getVenues(): Promise<Venue[]> {
    return await db.select().from(venues).where(eq(venues.isActive, true)).orderBy(asc(venues.name));
  }

  async getVenue(id: string): Promise<Venue | undefined> {
    const [venue] = await db.select().from(venues).where(eq(venues.id, id));
    return venue || undefined;
  }

  async createVenue(venue: InsertVenue): Promise<Venue> {
    const [newVenue] = await db.insert(venues).values(venue).returning();
    return newVenue;
  }

  async getRecipeCategories(): Promise<RecipeCategory[]> {
    return await db.select().from(recipeCategories)
      .where(eq(recipeCategories.isActive, true))
      .orderBy(asc(recipeCategories.sortOrder));
  }

  async createRecipeCategory(category: InsertRecipeCategory): Promise<RecipeCategory> {
    const [newCategory] = await db.insert(recipeCategories).values(category).returning();
    return newCategory;
  }

  async updateRecipeCategory(id: string, updates: Partial<InsertRecipeCategory>): Promise<RecipeCategory | undefined> {
    const [updated] = await db.update(recipeCategories)
      .set(updates)
      .where(eq(recipeCategories.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteRecipeCategory(id: string): Promise<boolean> {
    // First delete all recipes in this category
    await db.delete(recipes).where(eq(recipes.categoryId, id));
    
    // Then delete the category
    const result = await db.delete(recipeCategories).where(eq(recipeCategories.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getRecipesByCategory(categoryId: string): Promise<Recipe[]> {
    return await db.select().from(recipes)
      .where(and(
        eq(recipes.categoryId, categoryId),
        eq(recipes.isActive, true)
      ))
      .orderBy(asc(recipes.name));
  }

  async getRecipesForVenue(venueId: string): Promise<Recipe[]> {
    return await db.select().from(recipes)
      .where(and(
        eq(recipes.isActive, true),
        sql`(${recipes.venueType} = 'all' OR ${venueId} = ANY(${recipes.venueIds}))`
      ))
      .orderBy(asc(recipes.name));
  }

  async getRecipe(id: string): Promise<Recipe | undefined> {
    const [recipe] = await db.select().from(recipes).where(eq(recipes.id, id));
    return recipe || undefined;
  }

  async createRecipe(recipe: InsertRecipe): Promise<Recipe> {
    const [newRecipe] = await db.insert(recipes).values(recipe).returning();
    return newRecipe;
  }

  async updateRecipe(id: string, updates: Partial<InsertRecipe>): Promise<Recipe | undefined> {
    // Fix type issues by properly handling array fields
    const updateData: any = { ...updates };
    if (updateData.instructions && Array.isArray(updateData.instructions)) {
      updateData.instructions = updateData.instructions as string[];
    }
    if (updateData.ingredients && Array.isArray(updateData.ingredients)) {
      updateData.ingredients = updateData.ingredients;
    }
    if (updateData.venueIds && Array.isArray(updateData.venueIds)) {
      updateData.venueIds = updateData.venueIds as string[];
    }
    
    const [recipe] = await db.update(recipes).set(updateData).where(eq(recipes.id, id)).returning();
    return recipe || undefined;
  }

  async getProductCategories(): Promise<ProductCategory[]> {
    return await db.select().from(productCategories)
      .where(eq(productCategories.isActive, true))
      .orderBy(asc(productCategories.sortOrder));
  }

  async createProductCategory(category: InsertProductCategory): Promise<ProductCategory> {
    const [newCategory] = await db.insert(productCategories).values(category).returning();
    return newCategory;
  }

  async updateProductCategory(id: string, updates: Partial<InsertProductCategory>): Promise<ProductCategory | undefined> {
    const [updated] = await db.update(productCategories)
      .set(updates)
      .where(eq(productCategories.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteProductCategory(id: string): Promise<boolean> {
    // First update all products in this category to have no category
    await db.update(products)
      .set({ categoryId: null })
      .where(eq(products.categoryId, id));
    
    // Then delete the category
    const result = await db.delete(productCategories).where(eq(productCategories.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getProducts(): Promise<Product[]> {
    return await db.select().from(products)
      .where(eq(products.isActive, true))
      .orderBy(asc(products.name));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values([product]).returning();
    return newProduct;
  }

  async getProductInventoryByVenue(venueId: string): Promise<(ProductInventory & { product: Product; category: ProductCategory })[]> {
    return await db.select({
      id: productInventory.id,
      productId: productInventory.productId,
      venueId: productInventory.venueId,
      currentStock: productInventory.currentStock,
      isAvailable: productInventory.isAvailable,
      lastUpdated: productInventory.lastUpdated,
      product: products,
      category: productCategories,
    })
    .from(productInventory)
    .innerJoin(products, eq(productInventory.productId, products.id))
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(eq(productInventory.venueId, venueId))
    .orderBy(asc(productCategories.sortOrder), asc(products.name));
  }

  async updateProductInventory(productId: string, venueId: string, updates: Partial<InsertProductInventory>): Promise<ProductInventory | undefined> {
    const [inventory] = await db.update(productInventory)
      .set({ ...updates, lastUpdated: sql`now()` })
      .where(and(
        eq(productInventory.productId, productId),
        eq(productInventory.venueId, venueId)
      ))
      .returning();
    return inventory || undefined;
  }

  async createProductMovement(movement: InsertProductMovement): Promise<ProductMovement> {
    const [newMovement] = await db.insert(productMovements).values([movement]).returning();
    return newMovement;
  }

  async getProductMovements(venueId: string, limit = 50): Promise<(ProductMovement & { product: Product; user: User })[]> {
    return await db.select({
      id: productMovements.id,
      productId: productMovements.productId,
      venueId: productMovements.venueId,
      userId: productMovements.userId,
      type: productMovements.type,
      quantity: productMovements.quantity,
      reason: productMovements.reason,
      photoUrl: productMovements.photoUrl,
      createdAt: productMovements.createdAt,
      product: products,
      user: users,
    })
    .from(productMovements)
    .innerJoin(products, eq(productMovements.productId, products.id))
    .innerJoin(users, eq(productMovements.userId, users.id))
    .where(eq(productMovements.venueId, venueId))
    .orderBy(desc(productMovements.createdAt))
    .limit(limit);
  }

  async getSchedulesByUser(userId: string, month: string): Promise<Schedule[]> {
    return await db.select().from(schedules)
      .where(and(
        eq(schedules.userId, userId),
        sql`${schedules.date} LIKE ${month + '%'}`
      ))
      .orderBy(asc(schedules.date));
  }

  async getSchedulesByVenue(venueId: string, month: string): Promise<(Schedule & { user: User })[]> {
    return await db.select({
      id: schedules.id,
      userId: schedules.userId,
      venueId: schedules.venueId,
      date: schedules.date,
      shiftType: schedules.shiftType,
      startTime: schedules.startTime,
      endTime: schedules.endTime,
      isApproved: schedules.isApproved,
      createdAt: schedules.createdAt,
      user: users,
    })
    .from(schedules)
    .innerJoin(users, eq(schedules.userId, users.id))
    .where(and(
      eq(schedules.venueId, venueId),
      sql`${schedules.date} LIKE ${month + '%'}`
    ))
    .orderBy(asc(schedules.date));
  }

  async createSchedule(schedule: InsertSchedule): Promise<Schedule> {
    // Use ON CONFLICT to update existing records instead of creating duplicates
    const [newSchedule] = await db.insert(schedules)
      .values(schedule)
      .onConflictDoUpdate({
        target: [schedules.userId, schedules.date],
        set: {
          shiftType: schedule.shiftType,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          isApproved: schedule.isApproved,
        }
      })
      .returning();
    return newSchedule;
  }

  async deleteSchedule(userId: string, date: string): Promise<void> {
    await db.delete(schedules)
      .where(and(
        eq(schedules.userId, userId),
        eq(schedules.date, date)
      ));
  }

  async updateSchedule(id: string, updates: Partial<InsertSchedule>): Promise<Schedule | undefined> {
    const [schedule] = await db.update(schedules).set(updates).where(eq(schedules.id, id)).returning();
    return schedule || undefined;
  }

  async getNotificationsByUser(userId: string): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values([notification]).returning();
    return newNotification;
  }

  async markNotificationRead(id: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    const [product] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    return product || undefined;
  }

  async createProductInventory(inventory: InsertProductInventory): Promise<ProductInventory> {
    const [newInventory] = await db.insert(productInventory).values([inventory]).returning();
    return newInventory;
  }
}

export const storage = new DatabaseStorage();
