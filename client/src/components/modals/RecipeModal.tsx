import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";
import type { RecipeCategory, Recipe } from "@shared/schema";
import { ImageUploader } from "@/components/ImageUploader";

interface RecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipe?: Recipe; // Recipe to edit (optional)
  defaultCategoryId?: string; // Pre-select category when creating
  onSuccess?: () => void;
}

export function RecipeModal({ isOpen, onClose, recipe, defaultCategoryId, onSuccess }: RecipeModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ingredients, setIngredients] = useState<Array<{ name: string; amount: string }>>([
    { name: "", amount: "" }
  ]);

  // Reset form when recipe changes or modal opens
  useEffect(() => {
    if (isOpen) {
      if (recipe) {
        setName(recipe.name || "");
        setCategoryId(recipe.categoryId || "");
        setDescription(recipe.description || "");
        setInstructions(recipe.instructions?.join('\n') || "");
        setImageUrl(recipe.imageUrl || "");
        setIngredients(
          recipe.ingredients && recipe.ingredients.length > 0 
            ? recipe.ingredients 
            : [{ name: "", amount: "" }]
        );
      } else {
        setName("");
        setCategoryId(defaultCategoryId || "");
        setDescription("");
        setInstructions("");
        setImageUrl("");
        setIngredients([{ name: "", amount: "" }]);
      }
    }
  }, [isOpen, recipe]);

  // Load categories
  const { data: categories } = useQuery<RecipeCategory[]>({
    queryKey: ["/api/recipe-categories"],
    enabled: isOpen,
  });

  const recipeRequestMutation = useMutation({
    mutationFn: async (recipeData: any) => {
      const url = recipe ? `/api/recipes/${recipe.id}` : "/api/recipes";
      const method = recipe ? "PATCH" : "POST";
      
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipeData),
      });
      if (!response.ok) throw new Error(`Failed to ${recipe ? 'update' : 'create'} recipe`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipe-categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/recipes"] });
      toast({
        title: recipe ? "Техкарта обновлена" : "Техкарта создана",
        description: `${name} успешно ${recipe ? 'обновлена' : 'добавлена'}`,
      });
      onSuccess?.();
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: `Не удалось ${recipe ? 'обновить' : 'создать'} техкарту`,
        variant: "destructive",
      });
    },
  });

  const addIngredient = () => {
    setIngredients([...ingredients, { name: "", amount: "" }]);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length > 1) {
      setIngredients(ingredients.filter((_, i) => i !== index));
    }
  };

  const updateIngredient = (index: number, field: 'name' | 'amount', value: string) => {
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
    const validIngredients = ingredients.filter(ing => ing.name.trim() && ing.amount.trim());
    if (validIngredients.length === 0) {
      toast({
        title: "Ошибка",
        description: "Добавьте хотя бы один ингредиент",
        variant: "destructive",
      });
      return;
    }

    const recipeData = {
      name: name.trim(),
      categoryId,
      description: description.trim() || null,
      instructions: instructionsArray,
      ingredients: validIngredients,
      imageUrl: imageUrl || null,
      venueType: "all",
      venueIds: [],
      isActive: true,
    };

    recipeRequestMutation.mutate(recipeData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {recipe ? "Редактировать рецепт" : "Добавить рецепт"}
          </DialogTitle>
          <DialogDescription>
            {recipe ? "Изменить данные рецепта" : "Создать новый рецепт"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Название */}
          <div className="space-y-2">
            <Label htmlFor="recipeName">Название рецепта</Label>
            <Input
              id="recipeName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Мохито классический"
              required
            />
          </div>

          {/* Категория */}
          <div className="space-y-2">
            <Label htmlFor="recipeCategory">Категория</Label>
            <Select value={categoryId} onValueChange={setCategoryId} required>
              <SelectTrigger>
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

          {/* Описание */}
          <div className="space-y-2">
            <Label htmlFor="recipeDescription">Описание (опционально)</Label>
            <Textarea
              id="recipeDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Краткое описание коктейля"
              rows={2}
            />
          </div>

          {/* Изображение рецепта */}
          <div className="space-y-2">
            <Label>Фото рецепта</Label>
            <ImageUploader
              currentImage={imageUrl}
              onImageChange={setImageUrl}
            />
          </div>

          {/* Ингредиенты */}
          <div className="space-y-2">
            <Label>Ингредиенты</Label>
            {ingredients.map((ingredient, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  placeholder="Название ингредиента"
                  value={ingredient.name}
                  onChange={(e) => updateIngredient(index, 'name', e.target.value)}
                  className="flex-1"
                />
                <Input
                  placeholder="Количество"
                  value={ingredient.amount}
                  onChange={(e) => updateIngredient(index, 'amount', e.target.value)}
                  className="w-24"
                />
                {ingredients.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeIngredient(index)}
                    className="px-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={addIngredient}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Добавить ингредиент
            </Button>
          </div>

          {/* Инструкции */}
          <div className="space-y-2">
            <Label htmlFor="recipeInstructions">Инструкции приготовления</Label>
            <Textarea
              id="recipeInstructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Каждый шаг с новой строки&#10;1. Первый шаг&#10;2. Второй шаг"
              rows={6}
            />
          </div>

          {/* Кнопки */}
          <div className="flex gap-2 pt-4">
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
              disabled={recipeRequestMutation.isPending}
            >
              {recipeRequestMutation.isPending 
                ? "Сохранение..." 
                : recipe ? "Обновить" : "Добавить"
              }
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}