import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ManagerPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ManagerPanelModal({ isOpen, onClose }: ManagerPanelModalProps) {
  const managerFeatures = [
    {
      id: "recipes",
      title: "Управление техкартами",
      description: "Добавить, редактировать коктейли",
      icon: "local_bar",
      gradient: "from-blue-500 to-blue-600",
    },
    {
      id: "products",
      title: "Управление продукцией",
      description: "Добавить новые продукты",
      icon: "inventory_2",
      gradient: "from-green-500 to-green-600",
    },
    {
      id: "staff",
      title: "Управление барменами",
      description: "Добавить сотрудников, настроить график",
      icon: "group",
      gradient: "from-purple-500 to-purple-600",
    },
    {
      id: "reports",
      title: "Отчёты и аналитика",
      description: "Статистика по заведениям",
      icon: "analytics",
      gradient: "from-orange-500 to-orange-600",
    },
    {
      id: "notifications",
      title: "Уведомления",
      description: "Настроить оповещения",
      icon: "notifications",
      gradient: "from-red-500 to-red-600",
    },
  ];

  const handleFeatureClick = (featureId: string) => {
    // TODO: Implement navigation to specific manager features
    console.log(`Opening manager feature: ${featureId}`);
    // For now, just show a placeholder notification
    alert(`Функция "${featureId}" будет реализована в следующих версиях`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-gray-900 dark:text-white">
              Панель барменеджера
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="p-2 text-gray-500 dark:text-gray-400"
            >
              <span className="material-icons">close</span>
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {managerFeatures.map((feature) => (
            <Button
              key={feature.id}
              onClick={() => handleFeatureClick(feature.id)}
              className={`w-full flex items-center space-x-3 p-4 bg-gradient-to-r ${feature.gradient} text-white rounded-lg ripple-effect hover:scale-[1.02] transition-transform border-0 h-auto`}
            >
              <span className="material-icons text-xl">{feature.icon}</span>
              <div className="text-left flex-1">
                <p className="font-medium text-base">{feature.title}</p>
                <p className="text-sm opacity-90 mt-1">{feature.description}</p>
              </div>
              <span className="material-icons opacity-70">chevron_right</span>
            </Button>
          ))}
        </div>
        
        <div className="pt-4 border-t border-gray-200 dark:border-gray-600">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Расширенные функции доступны только барменеджерам
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
