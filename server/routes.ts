import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcrypt";
import { z } from "zod";
import { 
  insertUserSchema, 
  insertProductCategorySchema,
  insertProductMovementSchema, 
  insertScheduleSchema 
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { pin } = req.body;
      
      if (!pin) {
        return res.status(400).json({ error: "PIN is required" });
      }

      const user = await storage.getUserByPin(pin);
      if (!user) {
        return res.status(401).json({ error: "Invalid PIN" });
      }

      const pinValid = await bcrypt.compare(pin, user.pinHash);
      if (!pinValid) {
        return res.status(401).json({ error: "Invalid PIN" });
      }

      if (!user.isActive) {
        return res.status(401).json({ error: "Account is disabled" });
      }

      // Return user without sensitive data
      const { pinHash, ...userWithoutPin } = user;
      res.json({ user: userWithoutPin });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get venues
  app.get("/api/venues", async (req, res) => {
    try {
      const venues = await storage.getVenues();
      res.json(venues);
    } catch (error) {
      console.error("Error fetching venues:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // User management routes (manager only)
  
  // Get users by venue
  app.get("/api/users/venue/:venueId", async (req, res) => {
    try {
      const { venueId } = req.params;
      const users = await storage.getUsersByVenue(venueId);
      res.json(users);
    } catch (error) {
      console.error("Error fetching users by venue:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create new user (manager only)
  app.post("/api/users", async (req, res) => {
    try {
      const { fullName, pin, role, venueId } = req.body;
      
      if (!fullName || !pin || !venueId) {
        return res.status(400).json({ error: "ФИО, PIN-код и заведение обязательны" });
      }

      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        return res.status(400).json({ error: "PIN-код должен состоять из 4 цифр" });
      }

      // Check if PIN already exists
      const existingUser = await storage.getUserByPin(pin);
      if (existingUser) {
        return res.status(400).json({ error: "Пользователь с таким PIN-кодом уже существует" });
      }

      const pinHash = await bcrypt.hash(pin, 10);
      
      const userData = {
        username: `user_${Date.now()}`, // Generate unique username
        fullName: fullName.trim(),
        pinHash,
        role: role || "bartender",
        venueId,
        isActive: true,
      };

      const user = await storage.createUser(userData);
      
      // Return user without sensitive data
      const { pinHash: _, ...userWithoutPin } = user;
      res.json(userWithoutPin);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get single user (for profile updates)
  app.get("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.getUser(id);
      
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      // Return user without sensitive data
      const { pinHash: _, ...userWithoutPin } = user;
      res.json(userWithoutPin);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update user profile (any authenticated user can update their own profile)
  app.patch("/api/users/profile", async (req, res) => {
    try {
      const { nickname, fullName, dateOfBirth } = req.body;
      
      // Get current user from session (assuming we have session middleware)
      // For now, we'll use a simple approach - the client should send the userId
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: "ID пользователя обязателен" });
      }
      
      // Filter out undefined values
      const updates: any = {};
      if (nickname !== undefined) updates.nickname = nickname.trim() || null;
      if (fullName !== undefined) updates.fullName = fullName.trim();
      if (dateOfBirth !== undefined) updates.dateOfBirth = dateOfBirth.trim() || null;
      
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: "Нет данных для обновления" });
      }
      
      const updated = await storage.updateUser(userId, updates);
      
      if (!updated) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      // Return user without sensitive data
      const { pinHash: _, ...userWithoutPin } = updated;
      res.json(userWithoutPin);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update user (manager only)
  app.patch("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { fullName, role, venueId, isActive } = req.body;
      
      // Filter out undefined values
      const updates: any = {};
      if (fullName !== undefined) updates.fullName = fullName;
      if (role !== undefined) updates.role = role;
      if (venueId !== undefined) updates.venueId = venueId;
      if (isActive !== undefined) updates.isActive = isActive;
      
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: "Нет данных для обновления" });
      }
      
      const updated = await storage.updateUser(id, updates);
      
      if (!updated) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Deactivate user (manager only)
  app.delete("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      const updated = await storage.updateUser(id, { isActive: false });
      
      if (!updated) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deactivating user:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Recipe categories
  app.get("/api/recipe-categories", async (req, res) => {
    try {
      const categories = await storage.getRecipeCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching recipe categories:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create recipe category (manager only)
  app.post("/api/recipe-categories", async (req, res) => {
    try {
      const { name, imageUrl, sortOrder, isActive } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      const category = await storage.createRecipeCategory({
        name: name.trim(),
        imageUrl: imageUrl || null,
        sortOrder: sortOrder || 1,
        isActive: isActive !== undefined ? isActive : true,
      });

      res.json(category);
    } catch (error) {
      console.error("Error creating recipe category:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update recipe category (manager only)
  app.patch("/api/recipe-categories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, imageUrl, sortOrder, isActive } = req.body;
      
      const updates: any = {};
      if (name !== undefined) updates.name = name.trim();
      if (imageUrl !== undefined) updates.imageUrl = imageUrl;
      if (sortOrder !== undefined) updates.sortOrder = sortOrder;
      if (isActive !== undefined) updates.isActive = isActive;
      
      const updated = await storage.updateRecipeCategory(id, updates);
      if (!updated) {
        return res.status(404).json({ error: "Category not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating recipe category:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete recipe category (manager only)
  app.delete("/api/recipe-categories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      const deleted = await storage.deleteRecipeCategory(id);
      if (!deleted) {
        return res.status(404).json({ error: "Category not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting recipe category:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Recipes by category
  app.get("/api/recipes/category/:categoryId", async (req, res) => {
    try {
      const { categoryId } = req.params;
      const recipes = await storage.getRecipesByCategory(categoryId);
      res.json(recipes);
    } catch (error) {
      console.error("Error fetching recipes:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Recipes for venue
  app.get("/api/recipes/venue/:venueId", async (req, res) => {
    try {
      const { venueId } = req.params;
      const recipes = await storage.getRecipesForVenue(venueId);
      res.json(recipes);
    } catch (error) {
      console.error("Error fetching venue recipes:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Recipe details
  app.get("/api/recipes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const recipe = await storage.getRecipe(id);
      if (!recipe) {
        return res.status(404).json({ error: "Recipe not found" });
      }
      res.json(recipe);
    } catch (error) {
      console.error("Error fetching recipe:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Product categories
  app.get("/api/product-categories", async (req, res) => {
    try {
      const categories = await storage.getProductCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching product categories:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create product category (manager only)
  app.post("/api/product-categories", async (req, res) => {
    try {
      const categoryData = insertProductCategorySchema.parse(req.body);
      const category = await storage.createProductCategory(categoryData);
      res.json(category);
    } catch (error) {
      console.error("Error creating product category:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update product category (manager only)
  app.patch("/api/product-categories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertProductCategorySchema.partial().parse(req.body);
      
      const updated = await storage.updateProductCategory(id, updates);
      if (!updated) {
        return res.status(404).json({ error: "Category not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating product category:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete product category (manager only)
  app.delete("/api/product-categories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteProductCategory(id);
      
      if (!success) {
        return res.status(404).json({ error: "Category not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting product category:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Product inventory by venue
  app.get("/api/inventory/:venueId", async (req, res) => {
    try {
      const { venueId } = req.params;
      const inventory = await storage.getProductInventoryByVenue(venueId);
      res.json(inventory);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update product availability
  app.patch("/api/inventory/:productId/venue/:venueId", async (req, res) => {
    try {
      const { productId, venueId } = req.params;
      const { isAvailable, currentStock } = req.body;
      
      const updated = await storage.updateProductInventory(productId, venueId, {
        isAvailable,
        currentStock,
      });
      
      if (!updated) {
        return res.status(404).json({ error: "Inventory not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating inventory:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all products
  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create new product (bar manager only)
  app.post("/api/products", async (req, res) => {
    try {
      const { name, categoryId, unit, venueId, initialStock } = req.body;
      
      if (!name || !categoryId || !unit || !venueId) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const product = await storage.createProduct({
        name: name.trim(),
        categoryId,
        unit: unit.trim(),
        isActive: true,
      });

      // Create initial inventory for the venue
      if (product && initialStock > 0) {
        await storage.createProductInventory({
          productId: product.id,
          venueId,
          currentStock: initialStock,
          isAvailable: true,
        });
      } else if (product) {
        await storage.createProductInventory({
          productId: product.id,
          venueId,
          currentStock: 0,
          isAvailable: false,
        });
      }

      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update product (bar manager only)
  app.patch("/api/products/:productId", async (req, res) => {
    try {
      const { productId } = req.params;
      const { name, categoryId, unit } = req.body;

      if (!name || !categoryId || !unit) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const updated = await storage.updateProduct(productId, {
        name: name.trim(),
        categoryId,
        unit: unit.trim(),
      });

      if (!updated) {
        return res.status(404).json({ error: "Product not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create product movement (arrival/writeoff)
  app.post("/api/movements", async (req, res) => {
    try {
      const validatedData = insertProductMovementSchema.parse(req.body);
      const movement = await storage.createProductMovement(validatedData);
      
      // Update inventory based on movement
      if (movement.type === "arrival") {
        const currentInventory = await storage.getProductInventoryByVenue(movement.venueId!);
        const productInventory = currentInventory.find(inv => inv.productId === movement.productId);
        
        if (productInventory) {
          await storage.updateProductInventory(movement.productId!, movement.venueId!, {
            currentStock: productInventory.currentStock + movement.quantity,
            isAvailable: true,
          });
        }
      } else if (movement.type === "writeoff") {
        const currentInventory = await storage.getProductInventoryByVenue(movement.venueId!);
        const productInventory = currentInventory.find(inv => inv.productId === movement.productId);
        
        if (productInventory) {
          const newStock = Math.max(0, productInventory.currentStock - movement.quantity);
          await storage.updateProductInventory(movement.productId!, movement.venueId!, {
            currentStock: newStock,
          });
        }
      }
      
      res.json(movement);
    } catch (error) {
      console.error("Error creating movement:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get product movements for venue
  app.get("/api/movements/:venueId", async (req, res) => {
    try {
      const { venueId } = req.params;
      const movements = await storage.getProductMovements(venueId);
      res.json(movements);
    } catch (error) {
      console.error("Error fetching movements:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get users by venue (for bartender selection)
  app.get("/api/users/venue/:venueId", async (req, res) => {
    try {
      const { venueId } = req.params;
      const users = await storage.getUsersByVenue(venueId);
      res.json(users);
    } catch (error) {
      console.error("Error fetching users by venue:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get schedules for user
  app.get("/api/schedules/user/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const { month } = req.query;
      
      if (!month || typeof month !== "string") {
        return res.status(400).json({ error: "Month parameter is required (YYYY-MM format)" });
      }
      
      const schedules = await storage.getSchedulesByUser(userId, month);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching user schedules:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get schedules for venue
  app.get("/api/schedules/venue/:venueId", async (req, res) => {
    try {
      const { venueId } = req.params;
      const { month } = req.query;
      
      if (!month || typeof month !== "string") {
        return res.status(400).json({ error: "Month parameter is required (YYYY-MM format)" });
      }
      
      const schedules = await storage.getSchedulesByVenue(venueId, month);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching venue schedules:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create schedule entry (day off request)
  app.post("/api/schedules", async (req, res) => {
    try {
      const scheduleData = insertScheduleSchema.parse(req.body);
      const schedule = await storage.createSchedule(scheduleData);
      res.json(schedule);
    } catch (error) {
      console.error("Error creating schedule:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Delete schedule (clear day)
  app.delete("/api/schedules/:userId/:date", async (req, res) => {
    try {
      const { userId, date } = req.params;
      
      if (!userId || !date) {
        return res.status(400).json({ error: "Missing userId or date" });
      }

      await storage.deleteSchedule(userId, date);
      res.json({ message: "Schedule deleted successfully" });
    } catch (error) {
      console.error("Error deleting schedule:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update schedule (approve/reject day off request)
  app.patch("/api/schedules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { isApproved, shiftType } = req.body;
      
      const updated = await storage.updateSchedule(id, {
        isApproved,
        shiftType,
      });
      
      if (!updated) {
        return res.status(404).json({ error: "Schedule not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating schedule:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get notifications for user
  app.get("/api/notifications/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const notifications = await storage.getNotificationsByUser(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Mark notification as read
  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification read:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Create new recipe (bar manager only)
  app.post("/api/recipes", async (req, res) => {
    try {
      const { name, categoryId, description, instructions, ingredients, venueType, venueIds } = req.body;
      
      if (!name || !categoryId) {
        return res.status(400).json({ error: "Name and category are required" });
      }

      const recipe = await storage.createRecipe({
        name: name.trim(),
        categoryId,
        description: description?.trim() || null,
        instructions: instructions || [],
        ingredients: ingredients || [],
        venueType: venueType || "all",
        venueIds: venueIds || [],
        isActive: true,
      });

      res.json(recipe);
    } catch (error) {
      console.error("Error creating recipe:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update recipe (manager only)
  app.patch("/api/recipes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, categoryId, description, instructions, ingredients, venueType, venueIds, isActive } = req.body;
      
      const updates: any = {};
      if (name !== undefined) updates.name = name.trim();
      if (categoryId !== undefined) updates.categoryId = categoryId;
      if (description !== undefined) updates.description = description?.trim() || null;
      if (instructions !== undefined) updates.instructions = instructions;
      if (ingredients !== undefined) updates.ingredients = ingredients;
      if (venueType !== undefined) updates.venueType = venueType;
      if (venueIds !== undefined) updates.venueIds = venueIds;
      if (isActive !== undefined) updates.isActive = isActive;
      
      const updated = await storage.updateRecipe(id, updates);
      if (!updated) {
        return res.status(404).json({ error: "Recipe not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating recipe:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Update user profile
  app.patch("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { nickname, avatarUrl, pinHash } = req.body;
      
      const updates: any = {};
      if (nickname !== undefined) updates.nickname = nickname;
      if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;
      if (pinHash !== undefined) updates.pinHash = pinHash;
      
      const updated = await storage.updateUser(id, updates);
      if (!updated) {
        return res.status(404).json({ error: "User not found" });
      }
      
      const { pinHash: _, ...userWithoutPin } = updated;
      res.json(userWithoutPin);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Import object storage service
  const { ObjectStorageService } = await import("./objectStorage");

  // Serve public objects
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Serve private objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get upload URL for objects
  app.post("/api/objects/upload", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
