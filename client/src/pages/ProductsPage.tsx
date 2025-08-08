import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { ProductModal } from "@/components/modals/ProductModal";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ProductInventory, Product, ProductCategory } from "@shared/schema";

type ProductWithInventory = ProductInventory & { product: Product; category: ProductCategory };

export function ProductsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState<ProductWithInventory | null>(null);
  const [modalType, setModalType] = useState<"arrival" | "writeoff" | null>(null);

  const { data: inventory, isLoading } = useQuery<ProductWithInventory[]>({
    queryKey: ["/api/inventory", user?.venueId || "default"],
    enabled: !!user,
  });

  const { data: categories } = useQuery<ProductCategory[]>({
    queryKey: ["/api/product-categories"],
  });

  const toggleProductMutation = useMutation({
    mutationFn: async ({ productId, isAvailable }: { productId: string; isAvailable: boolean }) => {
      const response = await fetch(`/api/inventory/${productId}/venue/${user?.venueId || "default"}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable }),
      });
      if (!response.ok) throw new Error("Failed to update product");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
    },
  });

  const defaultProducts: ProductWithInventory[] = [
    {
      id: "1",
      productId: "1",
      venueId: user?.venueId || "default",
      currentStock: 2500,
      isAvailable: true,
      lastUpdated: new Date(),
      product: {
        id: "1",
        name: "Водка Абсолют",
        categoryId: "1",
        unit: "мл",
        isActive: true,
        createdAt: new Date(),
      },
      category: {
        id: "1",
        name: "Крепкий алкоголь",
        sortOrder: 1,
        isActive: true,
      },
    },
    {
      id: "2",
      productId: "2",
      venueId: user?.venueId || "default",
      currentStock: 0,
      isAvailable: false,
      lastUpdated: new Date(),
      product: {
        id: "2",
        name: "Сок апельсиновый",
        categoryId: "2",
        unit: "мл",
        isActive: true,
        createdAt: new Date(),
      },
      category: {
        id: "2",
        name: "Соки",
        sortOrder: 2,
        isActive: true,
      },
    },
  ];

  const displayInventory = inventory?.length ? inventory : defaultProducts;
  const displayCategories = categories?.length ? categories : [
    { id: "1", name: "Крепкий алкоголь", sortOrder: 1, isActive: true },
    { id: "2", name: "Соки", sortOrder: 2, isActive: true },
    { id: "3", name: "Сиропы", sortOrder: 3, isActive: true },
  ];

  const filteredProducts = displayInventory.filter((item) => {
    const matchesSearch = item.product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category.id === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleProductToggle = (productId: string, isAvailable: boolean) => {
    toggleProductMutation.mutate({ productId, isAvailable });
  };

  const openProductModal = (product: ProductWithInventory, type: "arrival" | "writeoff") => {
    setSelectedProduct(product);
    setModalType(type);
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Продукция</h2>
          <Skeleton className="w-10 h-10 rounded-lg" />
        </div>
        <Skeleton className="w-full h-12 mb-4 rounded-lg" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Продукция</h2>
        <Button
          variant="ghost"
          size="sm"
          className="p-2 bg-primary-50 dark:bg-gray-700 rounded-lg"
        >
          <span className="material-icons text-primary-500 dark:text-white">search</span>
        </Button>
      </div>

      {/* Search */}
      <Input
        type="text"
        placeholder="Поиск продуктов..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="mb-4"
      />

      {/* Category Tabs */}
      <div className="flex space-x-1 mb-4 bg-gray-100 dark:bg-gray-700 rounded-lg p-1 overflow-x-auto">
        <button
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "flex-shrink-0 py-2 px-3 text-sm font-medium rounded-md transition-colors",
            selectedCategory === "all"
              ? "text-white bg-primary-500"
              : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
          )}
        >
          Все
        </button>
        {displayCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={cn(
              "flex-shrink-0 py-2 px-3 text-sm font-medium rounded-md transition-colors",
              selectedCategory === category.id
                ? "text-white bg-primary-500"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {/* Products List */}
      <div className="space-y-3">
        {filteredProducts.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-700 rounded-xl p-4 material-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">{item.product.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{item.category.name}</p>
                <p className={cn(
                  "text-xs mt-1",
                  item.currentStock > 0 
                    ? "text-gray-400 dark:text-gray-500"
                    : "text-red-500"
                )}>
                  Остаток: {item.currentStock} {item.product.unit}
                </p>
              </div>
              {/* Toggle Switch */}
              <Switch
                checked={item.isAvailable}
                onCheckedChange={(checked) => handleProductToggle(item.productId || "", checked)}
                disabled={toggleProductMutation.isPending}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-600">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openProductModal(item, "arrival")}
                className="flex-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30"
              >
                <span className="material-icons text-sm mr-1">add_box</span>
                Приход
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openProductModal(item, "writeoff")}
                className="flex-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30"
              >
                <span className="material-icons text-sm mr-1">remove_box</span>
                Списание
              </Button>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <span className="material-icons text-6xl text-gray-300 dark:text-gray-600 mb-4">search_off</span>
          <p className="text-gray-500 dark:text-gray-400">Продукты не найдены</p>
        </div>
      )}

      {/* Product Modal */}
      {selectedProduct && modalType && (
        <ProductModal
          product={selectedProduct}
          type={modalType}
          isOpen={!!selectedProduct && !!modalType}
          onClose={() => {
            setSelectedProduct(null);
            setModalType(null);
          }}
        />
      )}
    </div>
  );
}
