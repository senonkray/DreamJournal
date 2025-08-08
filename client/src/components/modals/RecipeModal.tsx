import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { RecipeCategory } from "@shared/schema";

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
  const [ingredients, setIngredients] = useState("");

  // Load categories for recipe creation
  const { data: categories } = useQuery<RecipeCategory[]>({
    queryKey: ["/api/recipe-categories"],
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
    setIngredients("");
    onClose();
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

    const ingredientsArray = ingredients
      .split('\n')
      .map(line => {
        const parts = line.trim().split(' - ');
        if (parts.length >= 2) {
          return { name: parts[0].trim(), amount: parts[1].trim() };
        }
        return { name: line.trim(), amount: "" };
      })
      .filter(ingredient => ingredient.name.length > 0);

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
            <Label htmlFor="ingredients" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Ингредиенты
            </Label>
            <Textarea
              id="ingredients"
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="Каждый ингредиент с новой строки в формате:&#10;Белый ром - 60 мл&#10;Лайм - 1/2 шт&#10;Мята - 8-10 листиков"
              className="mt-1"
              rows={4}
            />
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