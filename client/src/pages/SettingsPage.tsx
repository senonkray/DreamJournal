import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/components/auth/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (!user) return null;

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Настройки</h1>
        <p className="text-gray-500 dark:text-gray-400">Управление профилем и приложением</p>
      </div>

      {/* Profile Section */}
      <div className="bg-white dark:bg-gray-700 rounded-xl p-4 material-shadow">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
            <span className="material-icons mr-2">person</span>
            Профиль
          </h2>
          <EditProfileDialog user={user} onSuccess={refreshUser} />
        </div>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-300">Имя:</span>
            <span className="font-medium text-gray-900 dark:text-white">{user.fullName}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-300">Никнейм:</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {user.nickname || "Не указан"}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-300">Дата рождения:</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {user.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString('ru-RU') : "Не указана"}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-300">Роль:</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {user.role === "manager" ? "Менеджер" : "Бармен"}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-300">Регистрация:</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {new Date(user.createdAt).toLocaleDateString('ru-RU')}
            </span>
          </div>
        </div>
      </div>

      {/* App Settings */}
      <div className="bg-white dark:bg-gray-700 rounded-xl p-4 material-shadow">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
          <span className="material-icons mr-2">tune</span>
          Настройки приложения
        </h2>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-gray-900 dark:text-white font-medium">Тема</span>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {theme === "dark" ? "Темная" : "Светлая"} тема
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={toggleTheme}
              className="flex items-center space-x-2"
            >
              <span className="material-icons text-sm">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
              <span>{theme === "dark" ? "Светлая" : "Темная"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <Button 
          variant="destructive" 
          size="lg" 
          onClick={logout}
          className="w-full flex items-center justify-center space-x-2"
        >
          <span className="material-icons">logout</span>
          <span>Выйти из аккаунта</span>
        </Button>
      </div>

      {/* Version Info */}
      <div className="text-center text-sm text-gray-400 dark:text-gray-500">
        Версия 1.0.0
      </div>
    </div>
  );
}

// Edit Profile Dialog Component
function EditProfileDialog({ user, onSuccess }: { user: any; onSuccess: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [fullName, setFullName] = useState(user.fullName);
  const [nickname, setNickname] = useState(user.nickname || "");
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || "");
  const [error, setError] = useState("");

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { fullName: string; nickname: string; dateOfBirth: string; userId: string }) => {
      const response = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update profile");
      }
      
      return response.json();
    },
    onSuccess: (updatedUser) => {
      setIsOpen(false);
      setError("");
      // Update localStorage with new user data
      localStorage.setItem("user", JSON.stringify(updatedUser));
      onSuccess();
    },
    onError: (err: any) => {
      setError(err.message || "Ошибка при обновлении профиля");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fullName.trim()) {
      setError("Имя обязательно для заполнения");
      return;
    }

    updateProfileMutation.mutate({
      fullName: fullName.trim(),
      nickname: nickname.trim(),
      dateOfBirth: dateOfBirth.trim(),
      userId: user.id,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <span className="material-icons mr-1 text-sm">edit</span>
          Изменить
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby="edit-profile-description">
        <DialogHeader>
          <DialogTitle>Редактировать профиль</DialogTitle>
        </DialogHeader>
        <div id="edit-profile-description" className="sr-only">
          Форма для изменения имени и никнейма пользователя
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div>
            <Label htmlFor="edit-fullName">Полное имя *</Label>
            <Input
              id="edit-fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Введите полное имя"
              disabled={updateProfileMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="edit-nickname">Никнейм</Label>
            <Input
              id="edit-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Введите никнейм (необязательно)"
              disabled={updateProfileMutation.isPending}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Никнейм будет отображаться в интерфейсе вместо полного имени
            </p>
          </div>

          <div>
            <Label htmlFor="edit-dateOfBirth">Дата рождения</Label>
            <Input
              id="edit-dateOfBirth"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              disabled={updateProfileMutation.isPending}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Дата рождения используется для поздравлений
            </p>
          </div>

          <div className="flex space-x-2 pt-4">
            <Button 
              type="submit" 
              disabled={updateProfileMutation.isPending} 
              className="flex-1"
            >
              {updateProfileMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                setIsOpen(false);
                setFullName(user.fullName);
                setNickname(user.nickname || "");
                setDateOfBirth(user.dateOfBirth || "");
                setError("");
              }}
              disabled={updateProfileMutation.isPending}
            >
              Отмена
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}