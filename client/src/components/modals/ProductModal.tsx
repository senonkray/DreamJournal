import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { ProductInventory, Product, ProductCategory } from "@shared/schema";

type ProductWithInventory = ProductInventory & { product: Product; category: ProductCategory };

interface ProductModalProps {
  product: ProductWithInventory;
  type: "arrival" | "writeoff";
  isOpen: boolean;
  onClose: () => void;
}

export function ProductModal({ product, type, isOpen, onClose }: ProductModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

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
        description: `${product.product.name}: ${quantity} ${product.product.unit}`,
      });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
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
      productId: product.productId,
      venueId: user?.venueId || product.venueId,
      userId: user?.id,
      type,
      quantity: parseInt(quantity),
      reason: reason.trim() || null,
      photoUrl: photoUrl.trim() || null,
    };

    createMovementMutation.mutate(movementData);
  };

  const handleClose = () => {
    setQuantity("");
    setReason("");
    setPhotoUrl("");
    onClose();
  };

  const isArrival = type === "arrival";
  const title = isArrival ? "Приход товара" : "Списание товара";
  const buttonText = isArrival ? "Зафиксировать приход" : "Зафиксировать списание";
  const buttonClass = isArrival 
    ? "bg-green-600 hover:bg-green-700 text-white" 
    : "bg-red-600 hover:bg-red-700 text-white";

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-gray-900 dark:text-white">
              {title}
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
        </DialogHeader>

        {/* Product Info */}
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 mb-4">
          <p className="font-medium text-gray-900 dark:text-white">{product.product.name}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{product.category.name}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Текущий остаток: {product.currentStock} {product.product.unit}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Quantity */}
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

          {/* Reason (required for writeoff) */}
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

          {/* Photo URL (optional) */}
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

          {/* Buttons */}
          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1"
              disabled={createMovementMutation.isPending}
            >
              Отмена
            </Button>
            <Button
              type="submit"
              className={`flex-1 ${buttonClass} border-0`}
              disabled={createMovementMutation.isPending}
            >
              {createMovementMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Сохранение...</span>
                </div>
              ) : (
                buttonText
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
