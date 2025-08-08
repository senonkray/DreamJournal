import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { ProductModal } from "@/components/modals/ProductModal";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { ProductInventory, Product, ProductCategory } from "@shared/schema";

type ProductWithInventory = ProductInventory & { product: Product; category: ProductCategory };

export function ProductsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState<ProductWithInventory | null>(null);
  const [modalType, setModalType] = useState<"arrival" | "writeoff" | "add" | "edit" | null>(null);
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryModalType, setCategoryModalType] = useState<"create" | "edit">("create");
  const [selectedCategoryToEdit, setSelectedCategoryToEdit] = useState<ProductCategory | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const { toast } = useToast();

  const { data: inventory, isLoading } = useQuery<ProductWithInventory[]>({
    queryKey: ["/api/inventory", user?.venueId],
    enabled: !!user?.venueId,
  });

  const { data: categories } = useQuery<ProductCategory[]>({
    queryKey: ["/api/product-categories"],
  });

  const toggleProductMutation = useMutation({
    mutationFn: async ({ productId, isAvailable }: { productId: string; isAvailable: boolean }) => {
      if (!user?.venueId) throw new Error("No venue selected");
      const response = await fetch(`/api/inventory/${productId}/venue/${user.venueId}`, {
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

  const createCategoryMutation = useMutation({
    mutationFn: async (categoryData: { name: string; sortOrder?: number }) => {
      const response = await fetch("/api/product-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(categoryData),
      });
      if (!response.ok) throw new Error("Failed to create category");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/product-categories"] });
      setShowCategoryModal(false);
      setNewCategoryName("");
      toast({
        title: "Категория создана",
        description: "Новая категория продукции успешно добавлена",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось создать категорию",
        variant: "destructive",
      });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const response = await fetch(`/api/product-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) throw new Error("Failed to update category");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/product-categories"] });
      setShowCategoryModal(false);
      setNewCategoryName("");
      setSelectedCategoryToEdit(null);
      toast({
        title: "Категория обновлена",
        description: "Категория продукции успешно изменена",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить категорию",
        variant: "destructive",
      });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const response = await fetch(`/api/product-categories/${categoryId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete category");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/product-categories"] });
      toast({
        title: "Категория удалена",
        description: "Категория продукции успешно удалена",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить категорию",
        variant: "destructive",
      });
    },
  });

  const displayInventory = inventory || [];
  const displayCategories = categories || [];

  const filteredProducts = displayInventory.filter((item) => {
    const matchesSearch = item.product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category.id === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleProductToggle = (productId: string, isAvailable: boolean) => {
    toggleProductMutation.mutate({ productId, isAvailable });
  };

  const openProductModal = (product: ProductWithInventory | null, type: "arrival" | "writeoff" | "add" | "edit") => {
    setSelectedProduct(product);
    setModalType(type);
  };

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast({
        title: "Ошибка",
        description: "Введите название категории",
        variant: "destructive",
      });
      return;
    }

    if (categoryModalType === "create") {
      createCategoryMutation.mutate({
        name: newCategoryName.trim(),
        sortOrder: (displayCategories.length + 1) * 10,
      });
    } else if (categoryModalType === "edit" && selectedCategoryToEdit) {
      updateCategoryMutation.mutate({
        id: selectedCategoryToEdit.id,
        name: newCategoryName.trim(),
      });
    }
  };

  const openCreateCategoryModal = () => {
    setCategoryModalType("create");
    setNewCategoryName("");
    setSelectedCategoryToEdit(null);
    setShowCategoryModal(true);
  };

  const openEditCategoryModal = (category: ProductCategory) => {
    setCategoryModalType("edit");
    setNewCategoryName(category.name);
    setSelectedCategoryToEdit(category);
    setShowCategoryModal(true);
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (confirm("Вы уверены, что хотите удалить эту категорию? Продукты останутся, но потеряют связь с категорией.")) {
      deleteCategoryMutation.mutate(categoryId);
    }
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
        <div className="flex items-center space-x-2">
          {user?.role === "manager" && (
            <>
              <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" onClick={openCreateCategoryModal}>
                    📂 Категория
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {categoryModalType === "create" ? "Создать категорию" : "Редактировать категорию"}
                    </DialogTitle>
                    <DialogDescription>
                      {categoryModalType === "create" 
                        ? "Введите название новой категории продуктов"
                        : "Измените название категории продуктов"
                      }
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Название категории"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleCreateCategory()}
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowCategoryModal(false)}
                        className="flex-1"
                      >
                        Отмена
                      </Button>
                      <Button
                        onClick={handleCreateCategory}
                        disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                        className="flex-1 bg-primary-500 hover:bg-primary-600"
                      >
                        {createCategoryMutation.isPending || updateCategoryMutation.isPending 
                          ? "Сохранение..." 
                          : categoryModalType === "create" ? "Создать" : "Сохранить"
                        }
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              <Button
                onClick={() => {
                  setSelectedProduct(null);
                  setModalType("add");
                }}
                className="bg-primary-500 hover:bg-primary-600 text-white"
                size="sm"
              >
                <span className="material-icons text-sm mr-1">add</span>
                Добавить
              </Button>
            </>
          )}
          <div className="bg-primary-500 rounded-lg p-2">
            <span className="material-icons text-white">inventory_2</span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-4">
        <Input
          type="text"
          placeholder="Поиск продуктов..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600"
        />
        <span className="material-icons absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl">
          search
        </span>
      </div>

      {/* Category Filter */}
      <div className="flex space-x-2 mb-4 overflow-x-auto">
        <button
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap",
            selectedCategory === "all"
              ? "bg-primary-500 text-white"
              : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
          )}
        >
          Все
        </button>
        {displayCategories.map((category) => (
          <div key={category.id} className="relative group">
            <button
              onClick={() => setSelectedCategory(category.id)}
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap",
                selectedCategory === category.id
                  ? "bg-primary-500 text-white"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              )}
            >
              {category.name}
            </button>
            {user?.role === "manager" && (
              <div className="absolute top-0 right-0 -mt-1 -mr-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditCategoryModal(category);
                    }}
                    className="w-5 h-5 bg-blue-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-blue-600"
                    title="Редактировать"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCategory(category.id);
                    }}
                    className="w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-red-600"
                    title="Удалить"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Products List */}
      <div className="space-y-3">
        {filteredProducts.map((item) => {
          const isExpanded = expandedProduct === item.id;
          
          return (
            <div key={item.id} className="bg-white dark:bg-gray-700 rounded-xl material-shadow overflow-hidden">
              {/* Main Product Row - Always Visible */}
              <div 
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                onClick={() => setExpandedProduct(isExpanded ? null : item.id)}
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">{item.product.name}</p>
                </div>
                
                {/* Toggle Switch - Always Visible */}
                <Switch
                  checked={item.isAvailable}
                  onCheckedChange={(checked) => handleProductToggle(item.productId || "", checked)}
                  disabled={toggleProductMutation.isPending}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              {/* Expanded Details - Only when clicked */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
                  {/* Product Details */}
                  <div className="pt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-500 dark:text-gray-400">Категория: {item.category.name}</p>
                      {user?.role === "manager" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openProductModal(item, "edit");
                          }}
                          className="text-gray-400 hover:text-primary-500 transition-colors"
                        >
                          <span className="material-icons text-sm">edit</span>
                        </button>
                      )}
                    </div>
                    <p className={cn(
                      "text-sm",
                      item.currentStock > 0 
                        ? "text-gray-600 dark:text-gray-300"
                        : "text-red-500"
                    )}>
                      Остаток: {item.currentStock} {item.product.unit}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openProductModal(item, "arrival");
                      }}
                      className="flex-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30"
                    >
                      <span className="material-icons text-sm mr-1">add_box</span>
                      Приход
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openProductModal(item, "writeoff");
                      }}
                      className="flex-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30"
                    >
                      <span className="material-icons text-sm mr-1">remove_box</span>
                      Списание
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <span className="material-icons text-6xl text-gray-300 dark:text-gray-600 mb-4">search_off</span>
          <p className="text-gray-500 dark:text-gray-400">Продукты не найдены</p>
        </div>
      )}

      {/* Product Modal */}
      {modalType && (
        <ProductModal
          product={selectedProduct}
          type={modalType}
          isOpen={!!modalType}
          onClose={() => {
            setSelectedProduct(null);
            setModalType(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
            setSelectedProduct(null);
            setModalType(null);
          }}
        />
      )}
    </div>
  );
}