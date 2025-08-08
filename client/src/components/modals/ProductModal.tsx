import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { ProductInventory, Product, ProductCategory } from "@shared/schema";

type ProductWithInventory = ProductInventory & { product: Product; category: ProductCategory };

interface ProductModalProps {
  product: ProductWithInventory | null;
  type: "arrival" | "writeoff" | "add" | "edit";
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ProductModal({ product, type, isOpen, onClose, onSuccess }: ProductModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  // Movement fields
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  
  // Product fields
  const [productName, setProductName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unit, setUnit] = useState("");
  const [initialStock, setInitialStock] = useState("");

  // Load categories for product creation/editing
  const { data: categories } = useQuery<ProductCategory[]>({
    queryKey: ["/api/product-categories"],
    enabled: isOpen && (type === "add" || type === "edit"),
  });

  const createMovementMutation = useMutation({
    mutationFn: async (movementData: any) => {
      const response = await fetch("/api/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(movementData),
      });
      if (!response.ok) throw new Error("Failed to create movement");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/movements"] });
      toast({
        title: type === "arrival" ? "Приход зафиксирован" : "Списание зафиксировано",
        description: `${product?.product.name}: ${quantity} ${product?.product.unit}`,
      });
      onSuccess?.();
      handleClose();
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: "Не удалось зафиксировать операцию",
        variant: "destructive",
      });
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData),
      });
      if (!response.ok) throw new Error("Failed to create product");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Продукт создан",
        description: `${productName} успешно добавлен`,
      });
      onSuccess?.();
      handleClose();
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: "Не удалось создать продукт",
        variant: "destructive",
      });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const response = await fetch(`/api/products/${product?.product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData),
      });
      if (!response.ok) throw new Error("Failed to update product");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Продукт обновлен",
        description: `${productName} успешно обновлен`,
      });
      onSuccess?.();
      handleClose();
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить продукт",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (type === "arrival" || type === "writeoff") {
      // Movement operations
      if (!quantity || parseInt(quantity) <= 0) {
        toast({
          title: "Ошибка",
          description: "Введите корректное количество",
          variant: "destructive",
        });
        return;
      }

      if (type === "writeoff" && !reason.trim()) {
        toast({
          title: "Ошибка", 
          description: "Укажите причину списания",
          variant: "destructive",
        });
        return;
      }

      const movementData = {
        productId: product?.productId,
        venueId: user?.venueId || product?.venueId,
        userId: user?.id,
        type,
        quantity: parseInt(quantity),
        reason: reason.trim() || null,
        photoUrl: photoUrl.trim() || null,
      };

      createMovementMutation.mutate(movementData);
    } else if (type === "add") {
      // Create new product
      if (!productName.trim() || !categoryId || !unit.trim()) {
        toast({
          title: "Ошибка",
          description: "Заполните все обязательные поля",
          variant: "destructive",
        });
        return;
      }

      const productData = {
        name: productName.trim(),
        categoryId,
        unit: unit.trim(),
        venueId: user?.venueId,
        initialStock: parseInt(initialStock) || 0,
      };

      createProductMutation.mutate(productData);
    } else if (type === "edit") {
      // Update existing product
      if (!productName.trim() || !categoryId || !unit.trim()) {
        toast({
          title: "Ошибка",
          description: "Заполните все обязательные поля",
          variant: "destructive",
        });
        return;
      }

      const productData = {
        name: productName.trim(),
        categoryId,
        unit: unit.trim(),
      };

      updateProductMutation.mutate(productData);
    }
  };

  // Initialize fields when opening for edit
  React.useEffect(() => {
    if (type === "edit" && product) {
      setProductName(product.product.name);
      setCategoryId(product.product.categoryId || "");
      setUnit(product.product.unit);
    } else if (type === "add") {
      setProductName("");
      setCategoryId("");
      setUnit("");
      setInitialStock("");
    }
  }, [type, product, isOpen]);

  const handleClose = () => {
    setQuantity("");
    setReason("");
    setPhotoUrl("");
    setProductName("");
    setCategoryId("");
    setUnit("");
    setInitialStock("");
    onClose();
  };

  const isArrival = type === "arrival";
  const isMovement = type === "arrival" || type === "writeoff";
  const isEdit = type === "edit";
  const isAdd = type === "add";
  
  const getTitle = () => {
    if (isArrival) return "Приход товара";
    if (type === "writeoff") return "Списание товара";
    if (isAdd) return "Добавить продукт";
    if (isEdit) return "Редактировать продукт";
    return "Продукт";
  };

  const getButtonText = () => {
    if (isArrival) return "Зафиксировать приход";
    if (type === "writeoff") return "Зафиксировать списание";
    if (isAdd) return "Создать продукт";
    if (isEdit) return "Сохранить изменения";
    return "Сохранить";
  };

  const getButtonClass = () => {
    if (isArrival) return "bg-green-600 hover:bg-green-700 text-white";
    if (type === "writeoff") return "bg-red-600 hover:bg-red-700 text-white";
    return "bg-primary-600 hover:bg-primary-700 text-white";
  };

  const getCurrentMutation = () => {
    if (isMovement) return createMovementMutation;
    if (isAdd) return createProductMutation;
    if (isEdit) return updateProductMutation;
    return createMovementMutation;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-gray-900 dark:text-white">
              {getTitle()}
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="p-2 text-gray-500 dark:text-gray-400"
            >
              <span className="material-icons">close</span>
            </Button>
          </div>
          <DialogDescription>
            {isMovement && "Зафиксируйте движение товара"}
            {isAdd && "Создайте новый продукт в системе"}
            {isEdit && "Редактируйте информацию о продукте"}
          </DialogDescription>
        </DialogHeader>

        {/* Product Info - only for movement operations */}
        {isMovement && product && (
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 mb-4">
            <p className="font-medium text-gray-900 dark:text-white">{product.product.name}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{product.category.name}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Текущий остаток: {product.currentStock} {product.product.unit}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product creation/editing fields */}
          {(isAdd || isEdit) && (
            <>
              <div>
                <Label htmlFor="productName" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Название продукта <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="productName"
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Введите название продукта"
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="category" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Категория <span className="text-red-500">*</span>
                </Label>
                <Select value={categoryId} onValueChange={setCategoryId} required>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="unit" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Единица измерения <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="мл, шт, кг, л..."
                  className="mt-1"
                  required
                />
              </div>

              {isAdd && (
                <div>
                  <Label htmlFor="initialStock" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Начальный остаток
                  </Label>
                  <Input
                    id="initialStock"
                    type="number"
                    min="0"
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    placeholder="0"
                    className="mt-1"
                  />
                </div>
              )}
            </>
          )}

          {/* Movement operation fields */}
          {isMovement && product && (
            <>
              <div>
                <Label htmlFor="quantity" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Количество ({product.product.unit})
                </Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder={`Введите количество в ${product.product.unit}`}
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="reason" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Причина {type === "writeoff" && <span className="text-red-500">*</span>}
                </Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    isArrival 
                      ? "Комментарий к приходу (необязательно)" 
                      : "Укажите причину списания"
                  }
                  className="mt-1"
                  rows={3}
                  required={type === "writeoff"}
                />
              </div>

              <div>
                <Label htmlFor="photoUrl" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Фото (необязательно)
                </Label>
                <Input
                  id="photoUrl"
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="Ссылка на фото"
                  className="mt-1"
                />
              </div>
            </>
          )}

          {/* Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1"
              disabled={getCurrentMutation().isPending}
            >
              Отмена
            </Button>
            <Button
              type="submit"
              className={`flex-1 ${getButtonClass()} border-0`}
              disabled={getCurrentMutation().isPending}
            >
              {getCurrentMutation().isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Сохранение...</span>
                </div>
              ) : (
                getButtonText()
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
