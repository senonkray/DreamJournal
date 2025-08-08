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
import type { RecipeCategory, Product } from "@shared/schema";

interface RecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function RecipeModal({ isOpen, onClose, onSuccess }: RecipeModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [ingredients, setIngredients] = useState<Array<{ productId: string; amount: string }>>([{ productId: "", amount: "" }]);

  // Load categories and products for recipe creation
  const { data: categories } = useQuery<RecipeCategory[]>({
    queryKey: ["/api/recipe-categories"],
    enabled: isOpen,
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    enabled: isOpen,
  });

  const createRecipeMutation = useMutation({
    mutationFn: async (recipeData: any) => {
      const response = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipeData),
      });
      if (!response.ok) throw new Error("Failed to create recipe");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipe-categories"] });
      toast({
        title: "Техкарта создана",
        description: `${name} успешно добавлена`,
      });
      onSuccess?.();
      handleClose();
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: "Не удалось создать техкарту",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setName("");
    setCategoryId("");
    setDescription("");
    setInstructions("");
    setIngredients([{ productId: "", amount: "" }]);
    onClose();
  };

  const addIngredient = () => {
    setIngredients([...ingredients, { productId: "", amount: "" }]);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length > 1) {
      setIngredients(ingredients.filter((_, i) => i !== index));
    }
  };

  const updateIngredient = (index: number, field: 'productId' | 'amount', value: string) => {
    const newIngredients = [...ingredients];
    newIngredients[index][field] = value;
    setIngredients(newIngredients);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !categoryId) {
      toast({
        title: "Ошибка",
        description: "Заполните название и категорию",
        variant: "destructive",
      });
      return;
    }

    const instructionsArray = instructions
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    // Валидация ингредиентов
    const validIngredients = ingredients.filter(ing => ing.productId && ing.amount.trim());
    if (validIngredients.length === 0) {
      toast({
        title: "Ошибка",
        description: "Добавьте хотя бы один ингредиент",
        variant: "destructive",
      });
      return;
    }

    const ingredientsArray = validIngredients.map(ing => {
      const product = products?.find(p => p.id === ing.productId);
      return {
        name: product?.name || ing.productId,
        amount: ing.amount.trim(),
        productId: ing.productId
      };
    });

    const recipeData = {
      name: name.trim(),
      categoryId,
      description: description.trim() || null,
      instructions: instructionsArray,
      ingredients: ingredientsArray,
      venueType: "all",
      venueIds: [],
    };

    createRecipeMutation.mutate(recipeData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Добавить техкарту</DialogTitle>
          <DialogDescription>
            Создайте новую техкарту с ингредиентами и инструкциями приготовления
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="recipeName" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Название техкарты <span className="text-red-500">*</span>
            </Label>
            <Input
              id="recipeName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Мохито, Олд Фешн..."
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
            <Label htmlFor="description" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Описание
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Краткое описание напитка..."
              className="mt-1"
              rows={2}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Ингредиенты <span className="text-red-500">*</span>
              </Label>
              <Button 
                type="button" 
                onClick={addIngredient}
                size="sm"
                variant="ghost"
                className="text-primary-600 hover:text-primary-700"
              >
                <span className="material-icons text-sm mr-1">add</span>
                Добавить
              </Button>
            </div>
            
            <div className="space-y-3">
              {ingredients.map((ingredient, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Select 
                      value={ingredient.productId} 
                      onValueChange={(value) => updateIngredient(index, 'productId', value)}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Выберите ингредиент" />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} ({product.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24">
                    <Input
                      type="text"
                      value={ingredient.amount}
                      onChange={(e) => updateIngredient(index, 'amount', e.target.value)}
                      placeholder="60 мл"
                      className="h-9"
                    />
                  </div>
                  {ingredients.length > 1 && (
                    <Button
                      type="button"
                      onClick={() => removeIngredient(index)}
                      size="sm"
                      variant="ghost"
                      className="h-9 w-9 p-0 text-red-500 hover:text-red-700"
                    >
                      <span className="material-icons text-sm">remove</span>
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="instructions" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Инструкция приготовления
            </Label>
            <Textarea
              id="instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Каждый шаг с новой строки:&#10;Добавьте мяту в бокал&#10;Налейте ром&#10;Долейте содовую"
              className="mt-1"
              rows={4}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
              Отмена
            </Button>
            <Button 
              type="submit" 
              className="flex-1 bg-primary-500 hover:bg-primary-600" 
              disabled={createRecipeMutation.isPending}
            >
              {createRecipeMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}