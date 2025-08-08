import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Recipe } from "@shared/schema";

interface RecipeDetailModalProps {
  recipe: Recipe;
  isOpen: boolean;
  onClose: () => void;
}

export function RecipeDetailModal({ recipe, isOpen, onClose }: RecipeDetailModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold">{recipe.name}</DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="p-2"
            >
              <span className="material-icons">close</span>
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-4">
          {recipe.imageUrl && (
            <img 
              src={recipe.imageUrl} 
              alt={recipe.name}
              className="w-full h-48 object-cover rounded-lg"
            />
          )}
          
          {recipe.description && (
            <p className="text-gray-600 dark:text-gray-300">{recipe.description}</p>
          )}
          
          {/* Ingredients */}
          {recipe.ingredients && recipe.ingredients.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Ингредиенты:</h4>
              <ul className="space-y-2">
                {recipe.ingredients.map((ingredient, index) => (
                  <li key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-gray-700 dark:text-gray-300">{ingredient.name}</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{ingredient.amount}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Instructions */}
          {recipe.instructions && recipe.instructions.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Приготовление:</h4>
              <ol className="space-y-3">
                {recipe.instructions.map((step, index) => (
                  <li key={index} className="flex space-x-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-primary-500 text-white text-sm font-medium rounded-full flex items-center justify-center">
                      {index + 1}
                    </span>
                    <p className="text-gray-700 dark:text-gray-300">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
