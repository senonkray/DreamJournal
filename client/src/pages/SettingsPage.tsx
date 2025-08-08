import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/components/auth/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ManagerPanelModal } from "@/components/modals/ManagerPanelModal";
import { hashPin } from "@/lib/auth";

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const [showManagerPanel, setShowManagerPanel] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [showPinChange, setShowPinChange] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const updateProfileMutation = useMutation({
    mutationFn: async (updates: any) => {
      const response = await fetch(`/api/users/${user?.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update profile");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
  });

  const handleNicknameUpdate = async () => {
    if (nickname.trim() && nickname !== user?.nickname) {
      await updateProfileMutation.mutateAsync({ nickname: nickname.trim() });
    }
  };

  const handlePinChange = async () => {
    if (newPin.length === 4 && newPin === confirmPin) {
      const pinHash = await hashPin(newPin);
      await updateProfileMutation.mutateAsync({ pinHash });
      setShowPinChange(false);
      setNewPin("");
      setConfirmPin("");
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Настройки</h2>
      
      {/* Profile Section */}
      <div className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4 mb-4">
        <h3 className="font-medium text-gray-900 dark:text-white mb-4">Профиль</h3>
        
        {/* Avatar */}
        <div className="flex items-center space-x-4 mb-4">
          <div className="relative">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-600 rounded-full flex items-center justify-center overflow-hidden">
              {user?.avatarUrl ? (
                <img 
                  src={user.avatarUrl} 
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="material-icons text-gray-500 dark:text-gray-400 text-2xl">person</span>
              )}
            </div>
            <Button
              size="sm"
              className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-500 text-white rounded-full p-0 min-w-0"
            >
              <span className="material-icons text-sm">edit</span>
            </Button>
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{user?.fullName}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">{user?.role}</p>
          </div>
        </div>
        
        {/* Profile Fields */}
        <div className="space-y-3">
          <div>
            <Label htmlFor="nickname" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Никнейм
            </Label>
            <div className="flex space-x-2 mt-1">
              <Input
                id="nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="flex-1"
                placeholder="Введите никнейм"
              />
              <Button 
                onClick={handleNicknameUpdate}
                disabled={!nickname.trim() || nickname === user?.nickname || updateProfileMutation.isPending}
                size="sm"
              >
                Сохранить
              </Button>
            </div>
          </div>
          
          <div>
            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Заведение
            </Label>
            <Input
              type="text"
              value="Центр"
              disabled
              className="mt-1"
            />
          </div>
        </div>
      </div>
      
      {/* Security Section */}
      <div className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4 mb-4">
        <h3 className="font-medium text-gray-900 dark:text-white mb-4">Безопасность</h3>
        
        {!showPinChange ? (
          <Button
            variant="outline"
            onClick={() => setShowPinChange(true)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <span className="material-icons text-primary-500">lock</span>
              <span>Изменить ПИН-код</span>
            </div>
            <span className="material-icons text-gray-400">chevron_right</span>
          </Button>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="newPin" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Новый ПИН-код
              </Label>
              <Input
                id="newPin"
                type="password"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="4 цифры"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="confirmPin" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Подтвердите ПИН-код
              </Label>
              <Input
                id="confirmPin"
                type="password"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="4 цифры"
                className="mt-1"
              />
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={handlePinChange}
                disabled={newPin.length !== 4 || newPin !== confirmPin || updateProfileMutation.isPending}
                size="sm"
                className="flex-1"
              >
                Сохранить
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowPinChange(false);
                  setNewPin("");
                  setConfirmPin("");
                }}
                size="sm"
                className="flex-1"
              >
                Отмена
              </Button>
            </div>
          </div>
        )}
      </div>
      
      {/* App Settings */}
      <div className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4 mb-4">
        <h3 className="font-medium text-gray-900 dark:text-white mb-4">Приложение</h3>
        
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center space-x-3">
            <span className="material-icons text-primary-500">palette</span>
            <span className="text-gray-900 dark:text-white">Тёмная тема</span>
          </div>
          <Switch
            checked={theme === "dark"}
            onCheckedChange={toggleTheme}
          />
        </div>
      </div>
      
      {/* Manager Mode */}
      {user?.role === "manager" && (
        <div className="gradient-primary rounded-xl p-4 text-white mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="material-icons">admin_panel_settings</span>
              <div>
                <p className="font-medium">Режим барменеджера</p>
                <p className="text-sm opacity-90">Расширенные возможности</p>
              </div>
            </div>
            <Button
              onClick={() => setShowManagerPanel(true)}
              className="bg-white/20 hover:bg-white/30 text-white border-0"
              size="sm"
            >
              Открыть
            </Button>
          </div>
        </div>
      )}
      
      {/* Logout */}
      <Button
        onClick={logout}
        variant="destructive"
        className="w-full flex items-center justify-center space-x-2"
      >
        <span className="material-icons">logout</span>
        <span>Выйти</span>
      </Button>

      {/* Manager Panel Modal */}
      <ManagerPanelModal
        isOpen={showManagerPanel}
        onClose={() => setShowManagerPanel(false)}
      />
    </div>
  );
}
