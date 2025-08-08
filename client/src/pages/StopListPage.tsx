import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductInventory, Product, ProductCategory } from "@shared/schema";

type ProductWithInventory = ProductInventory & { product: Product; category: ProductCategory };

export function StopListPage() {
  const { user } = useAuth();

  const { data: inventory, isLoading } = useQuery<ProductWithInventory[]>({
    queryKey: ["/api/inventory", user?.venueId || "default"],
    enabled: !!user,
  });

  // Mock data for demonstration
  const stoppedCocktails = [
    { name: "Мохито", reason: "Нет мяты свежей" },
    { name: "Пина Колада", reason: "Нет кокосового молока" },
  ];

  const stoppedProducts = inventory?.filter(item => !item.isAvailable) || [
    { product: { name: "Сок апельсиновый" }, category: { name: "Соки" } },
    { product: { name: "Мята свежая" }, category: { name: "Зелень" } },
  ];

  if (isLoading) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Стоп-лист</h2>
        <Skeleton className="w-full h-16 mb-4 rounded-lg" />
        <div className="space-y-4">
          <div>
            <Skeleton className="w-48 h-6 mb-3" />
            <div className="space-y-2">
              <Skeleton className="w-full h-16 rounded-lg" />
              <Skeleton className="w-full h-16 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hasStoppedItems = stoppedCocktails.length > 0 || stoppedProducts.length > 0;

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Стоп-лист</h2>
      
      {/* Auto-update indicator */}
      <div className="flex items-center space-x-2 mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <span className="material-icons text-primary-500 animate-spin">sync</span>
        <p className="text-sm text-blue-800 dark:text-blue-300">Обновляется автоматически</p>
      </div>

      {!hasStoppedItems ? (
        <div className="text-center py-12">
          <span className="material-icons text-6xl text-green-300 dark:text-green-600 mb-4">check_circle</span>
          <p className="text-gray-500 dark:text-gray-400 text-lg font-medium">Все продукты доступны</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">Отличная работа! Все позиции в наличии.</p>
        </div>
      ) : (
        <>
          {/* Stopped Cocktails */}
          {stoppedCocktails.length > 0 && (
            <div className="mb-6">
              <h3 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                <span className="material-icons mr-2 text-orange-500">local_bar</span>
                Коктейли в стопе
              </h3>
              <div className="space-y-2">
                {stoppedCocktails.map((cocktail, index) => (
                  <div key={index} className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3">
                    <p className="font-medium text-orange-800 dark:text-orange-300">{cocktail.name}</p>
                    <p className="text-sm text-orange-600 dark:text-orange-400">{cocktail.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stopped Products */}
          {stoppedProducts.length > 0 && (
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                <span className="material-icons mr-2 text-red-500">inventory_2</span>
                Продукты в стопе
              </h3>
              <div className="space-y-2">
                {stoppedProducts.map((item, index) => (
                  <div key={index} className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                    <p className="font-medium text-red-800 dark:text-red-300">{item.product.name}</p>
                    <p className="text-sm text-red-600 dark:text-red-400">{item.category.name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
