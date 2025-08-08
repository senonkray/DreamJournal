import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { RecipeDetailModal } from "@/components/modals/RecipeDetailModal";
import { RecipeModal } from "@/components/modals/RecipeModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImageUploader } from "@/components/ImageUploader";
import { ArrowLeft, Plus, Edit3, Trash2, Settings } from "lucide-react";
import type { RecipeCategory, Recipe } from "@shared/schema";

export function RecipesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);
  const [showEditRecipeModal, setShowEditRecipeModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [editingCategory, setEditingCategory] = useState<RecipeCategory | null>(null);

  const { data: categories, isLoading: categoriesLoading } = useQuery<RecipeCategory[]>({
    queryKey: ["/api/recipe-categories"],
  });

  const { data: recipes, isLoading: recipesLoading } = useQuery<Recipe[]>({
    queryKey: ["/api/recipes/category", selectedCategory],
    queryFn: async () => {
      if (!selectedCategory) return [];
      const response = await fetch(`/api/recipes/category/${selectedCategory}`);
      if (!response.ok) throw new Error('Failed to fetch recipes');
      return response.json();
    },
    enabled: !!selectedCategory,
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
      id: "classic",
      name: "Классические",
      imageUrl: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 1,
      isActive: true,
    },
    {
      id: "nonalcoholic", 
      name: "Безалкогольные",
      imageUrl: "https://images.unsplash.com/photo-1551024506-0bccd828d307?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 2,
      isActive: true,
    },
    {
      id: "author",
      name: "Авторские", 
      imageUrl: "https://images.unsplash.com/photo-1587223962930-cb7f31384c19?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 3,
      isActive: true,
    },
    {
      id: "shots",
      name: "Шоты",
      imageUrl: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
      sortOrder: 4,
      isActive: true,
    },
  ];

  const displayCategories = categories?.length ? categories : defaultCategories;

  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategory(categoryId);
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
  };

  const handleEditRecipe = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setShowEditRecipeModal(true);
  };

  const handleDeleteCategory = async (category: RecipeCategory) => {
    if (confirm(`Удалить категорию "${category.name}"? Все рецепты в этой категории также будут удалены.`)) {
      try {
        const response = await fetch(`/api/recipe-categories/${category.id}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          queryClient.invalidateQueries({ queryKey: ["/api/recipe-categories"] });
        }
      } catch (error) {
        console.error('Error deleting category:', error);
      }
    }
  };

  // Если выбрана категория, показываем рецепты этой категории
  if (selectedCategory) {
    const currentCategory = displayCategories.find(c => c.id === selectedCategory);
    
    return (
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToCategories}
              className="p-2"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {currentCategory?.name || 'Рецепты'}
            </h2>
          </div>
          {user?.role === "manager" && (
            <Button
              onClick={() => setShowAddRecipeModal(true)}
              className="bg-primary-500 hover:bg-primary-600"
            >
              <Plus className="w-4 h-4 mr-1" />
              Добавить рецепт
            </Button>
          )}
        </div>

        {recipesLoading ? (
          <div className="grid grid-cols-1 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {recipes && recipes.length > 0 ? (
              recipes.map((recipe) => (
                <div
                  key={recipe.id}
                  className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4 hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3
                        className="font-medium text-gray-900 dark:text-white cursor-pointer hover:text-primary-600"
                        onClick={() => setSelectedRecipe(recipe)}
                      >
                        {recipe.name}
                      </h3>
                      {recipe.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {recipe.description}
                        </p>
                      )}
                    </div>
                    {user?.role === "manager" && (
                      <div className="flex gap-2 ml-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditRecipe(recipe)}
                          className="p-2"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 dark:text-gray-400">
                  В этой категории пока нет рецептов
                </p>
                {user?.role === "manager" && (
                  <Button
                    onClick={() => setShowAddRecipeModal(true)}
                    className="mt-4 bg-primary-500 hover:bg-primary-600"
                  >
                    Добавить первый рецепт
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Модалы */}
        {selectedRecipe && (
          <RecipeDetailModal
            recipe={selectedRecipe}
            isOpen={!!selectedRecipe}
            onClose={() => setSelectedRecipe(null)}
          />
        )}

        {showAddRecipeModal && (
          <RecipeModal
            isOpen={showAddRecipeModal}
            onClose={() => setShowAddRecipeModal(false)}
            defaultCategoryId={selectedCategory}
          />
        )}

        {showEditRecipeModal && editingRecipe && (
          <RecipeModal
            isOpen={showEditRecipeModal}
            recipe={editingRecipe}
            onClose={() => {
              setShowEditRecipeModal(false);
              setEditingRecipe(null);
            }}
          />
        )}
      </div>
    );
  }

  // Показываем категории
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Техкарты</h2>
        {user?.role === "manager" && (
          <Button
            onClick={() => setShowCategoryModal(true)}
            className="bg-primary-500 hover:bg-primary-600"
          >
            <Plus className="w-4 h-4 mr-1" />
            Добавить категорию
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        {displayCategories.map((category) => (
          <div
            key={category.id}
            className="bg-white dark:bg-gray-700 rounded-xl material-shadow overflow-hidden hover:shadow-lg transition-shadow relative group"
          >
            {user?.role === "manager" && (
              <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingCategory(category);
                      setShowCategoryModal(true);
                    }}
                    className="p-1.5 bg-white/80 dark:bg-gray-800/80 hover:bg-white dark:hover:bg-gray-800"
                  >
                    <Settings className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCategory(category);
                    }}
                    className="p-1.5 bg-white/80 dark:bg-gray-800/80 hover:bg-red-100 dark:hover:bg-red-900 text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            )}
            <div
              onClick={() => handleCategoryClick(category.id)}
              className="cursor-pointer"
            >
              <img
                src={category.imageUrl || "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200"}
                alt={category.name}
                className="w-full h-32 object-cover"
              />
              <div className="p-3">
                <h3 className="font-medium text-gray-900 dark:text-white">{category.name}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Нажмите для просмотра рецептов
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Модал создания/редактирования категории */}
      {showCategoryModal && (
        <CategoryModal
          category={editingCategory}
          onClose={() => {
            setShowCategoryModal(false);
            setEditingCategory(null);
          }}
        />
      )}
    </div>
  );
}

// Компонент модального окна для создания/редактирования категории
function CategoryModal({ category, onClose }: { category?: RecipeCategory | null; onClose: () => void }) {
  const [categoryName, setCategoryName] = useState(category?.name || "");
  const [categoryImage, setCategoryImage] = useState(category?.imageUrl || "");
  const [sortOrder, setSortOrder] = useState(category?.sortOrder?.toString() || "1");
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) return;

    try {
      const url = category ? `/api/recipe-categories/${category.id}` : '/api/recipe-categories';
      const method = category ? 'PATCH' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: categoryName,
          imageUrl: categoryImage || "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
          sortOrder: parseInt(sortOrder) || 1,
          isActive: true,
        }),
      });

      if (response.ok) {
        queryClient.invalidateQueries({ queryKey: ["/api/recipe-categories"] });
        onClose();
      }
    } catch (error) {
      console.error('Error saving category:', error);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? "Редактировать категорию" : "Добавить категорию"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="categoryName">Название категории</Label>
            <Input
              id="categoryName"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="Например: Классические"
              required
            />
          </div>
          <div>
            <Label htmlFor="categoryImage">Изображение категории</Label>
            <ImageUploader
              currentImage={categoryImage || undefined}
              onImageChange={setCategoryImage}
            />
          </div>
          <div>
            <Label htmlFor="sortOrder">Приоритет (порядок отображения)</Label>
            <Input
              id="sortOrder"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="1"
              min="1"
              required
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Отмена
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary-500 hover:bg-primary-600"
            >
              {category ? "Обновить" : "Добавить"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}