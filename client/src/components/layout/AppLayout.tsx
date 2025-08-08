import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/components/auth/ThemeProvider";
import { PINAuth } from "@/components/auth/PINAuth";
import { BottomNavigation } from "./BottomNavigation";
import { RecipesPage } from "@/pages/RecipesPage";
import { ProductsPage } from "@/pages/ProductsPage";
import { StopListPage } from "@/pages/StopListPage";
import { SchedulePage } from "@/pages/SchedulePage";
import { SettingsPage } from "@/pages/SettingsPage";
import { StaffPage } from "@/pages/StaffPage";

export function AppLayout() {
  const { user, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("recipes");
  const [showAuth, setShowAuth] = useState(true);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-500">
        <div className="text-white text-center">
          <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
          <p>Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!user || showAuth) {
    return <PINAuth onSuccess={() => setShowAuth(false)} />;
  }

  // Navigation items vary by role
  const getNavigationItems = () => {
    const baseItems = [
      { id: "recipes", label: "Техкарты", icon: "local_bar" },
      { id: "products", label: "Продукция", icon: "inventory_2" },
      { id: "stoplist", label: "Стоп-лист", icon: "block" },
      { id: "schedule", label: "График", icon: "calendar_today" },
    ];

    if (user?.role === "manager") {
      baseItems.push({ id: "staff", label: "Персонал", icon: "people" });
    }

    baseItems.push({ id: "settings", label: "Настройки", icon: "settings" });
    return baseItems;
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "recipes":
        return <RecipesPage />;
      case "products":
        return <ProductsPage />;
      case "stoplist":
        return <StopListPage />;
      case "schedule":
        return <SchedulePage />;
      case "staff":
        return <StaffPage />;
      case "settings":
        return <SettingsPage />;
      default:
        return <RecipesPage />;
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-gray-800 min-h-screen relative">
      {/* Header */}
      <header className="bg-primary-500 dark:bg-gray-800 text-white p-4 material-shadow sticky top-0 z-30">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center overflow-hidden">
              {user.avatarUrl ? (
                <img 
                  src={user.avatarUrl} 
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="material-icons">person</span>
              )}
            </div>
            <div>
              <p className="font-medium">{user.fullName}</p>
              <p className="text-sm text-primary-100">{user.venueId ? "Venue" : "Все заведения"}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <span className="material-icons">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Content Area */}
      <main className="pb-16 min-h-[calc(100vh-80px)]">
        {renderTabContent()}
      </main>

      {/* Bottom Navigation */}
      <BottomNavigation 
        items={getNavigationItems()}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </div>
  );
}
