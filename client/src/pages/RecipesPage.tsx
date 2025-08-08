import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { RecipeDetailModal } from "@/components/modals/RecipeDetailModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RecipeCategory, Recipe } from "@shared/schema";

export function RecipesPage() {
  const { user } = useAuth();
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);

  const { data: categories, isLoading: categoriesLoading } = useQuery<RecipeCategory[]>({
    queryKey: ["/api/recipe-categories"],
  });

  if (categoriesLoading) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Техкарты</h2>
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-700 rounded-xl material-shadow overflow-hidden">
              <Skeleton className="w-full h-32" />
              <div className="p-3">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const defaultCategories = [
    {
      id: "1",
      name: "Классические",
      imageUrl: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 1,
      isActive: true,
    },
    {
      id: "2", 
      name: "Фруктовые",
      imageUrl: "https://images.unsplash.com/photo-1587223962930-cb7f31384c19?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 2,
      isActive: true,
    },
    {
      id: "3",
      name: "Крепкие", 
      imageUrl: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 3,
      isActive: true,
    },
    {
      id: "4",
      name: "Безалкогольные",
      imageUrl: "https://images.unsplash.com/photo-1551024506-0bccd828d307?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 4,
      isActive: true,
    },
  ];

  const displayCategories = categories?.length ? categories : defaultCategories;

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Техкарты</h2>
        <div className="flex items-center space-x-2">
          {user?.role === "bar_manager" && (
            <Button
              onClick={() => setShowAddRecipeModal(true)}
              className="bg-primary-500 hover:bg-primary-600 text-white"
              size="sm"
            >
              <span className="material-icons text-sm mr-1">add</span>
              Добавить
            </Button>
          )}
          <div className="bg-primary-500 rounded-lg p-2">
            <span className="material-icons text-white">restaurant_menu</span>
          </div>
        </div>
      </div>
      
      {/* Categories Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {displayCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => {
              // For demo, set a mock recipe
              setSelectedRecipe({
                id: "1",
                name: "Мохито классический",
                categoryId: category.id,
                imageUrl: "https://images.unsplash.com/photo-1551024506-0bccd828d307?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300",
                description: "Освежающий кубинский коктейль с мятой и лаймом",
                instructions: [
                  "В бокал положить мяту и раздавить мадлером",
                  "Добавить лайм и сахар, снова размять",
                  "Наполнить бокал льдом, добавить ром",
                  "Долить содовой водой и аккуратно перемешать",
                  "Украсить веточкой мяты"
                ],
                ingredients: [
                  { name: "Белый ром", amount: "50 мл" },
                  { name: "Содовая вода", amount: "100 мл" },
                  { name: "Мята свежая", amount: "8-10 листьев" },
                  { name: "Лайм", amount: "1/2 шт" },
                  { name: "Сахар тростниковый", amount: "2 ч.л." }
                ],
                venueType: "all",
                venueIds: null,
                isActive: true,
                createdAt: new Date(),
              });
            }}
            className="bg-white dark:bg-gray-700 rounded-xl material-shadow overflow-hidden ripple-effect hover:scale-[1.02] transition-transform"
          >
            <img 
              src={category.imageUrl || "/placeholder.jpg"} 
              alt={category.name}
              className="w-full h-32 object-cover"
            />
            <div className="p-3">
              <p className="font-medium text-gray-900 dark:text-white">{category.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {Math.floor(Math.random() * 20) + 5} коктейлей
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Featured Recipe */}
      <div className="gradient-primary rounded-xl p-4 text-white">
        <div className="flex items-center space-x-3">
          <span className="material-icons text-2xl">star</span>
          <div>
            <p className="font-medium">Рецепт дня</p>
            <p className="text-sm opacity-90">Мохито классический</p>
          </div>
        </div>
      </div>

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <RecipeDetailModal
          recipe={selectedRecipe}
          isOpen={!!selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
        />
      )}
    </div>
  );
}
