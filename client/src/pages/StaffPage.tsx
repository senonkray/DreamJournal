import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import type { User, Venue } from "@shared/schema";

export function StaffPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedVenue, setSelectedVenue] = useState<string>("");
  const [showAddUserModal, setShowAddUserModal] = useState(false);

  // Only managers can access this page
  if (user?.role !== "manager") {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <span className="material-icons text-6xl text-gray-300 dark:text-gray-600 mb-4">security</span>
        <p className="text-gray-500 dark:text-gray-400">Доступ разрешен только менеджерам</p>
      </div>
    );
  }

  const { data: venues, isLoading: venuesLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
  });

  const { data: staff, isLoading: staffLoading } = useQuery<User[]>({
    queryKey: ["/api/users/venue", selectedVenue],
    enabled: !!selectedVenue,
  });

  const displayVenues = venues || [];
  const displayStaff = staff || [];

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete user");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/venue"] });
    },
  });

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (confirm(`Вы действительно хотите уволить ${userName}?`)) {
      deleteUserMutation.mutate(userId);
    }
  };

  return (
    <div className="p-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Управление персоналом</h1>
          <p className="text-gray-500 dark:text-gray-400">Добавление и управление барменами</p>
        </div>
      </div>

      {/* Venue Selection */}
      <div className="mb-6">
        <Label htmlFor="venue-select">Выберите заведение</Label>
        <Select value={selectedVenue} onValueChange={setSelectedVenue}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Выберите заведение для просмотра персонала" />
          </SelectTrigger>
          <SelectContent>
            {displayVenues.map((venue) => (
              <SelectItem key={venue.id} value={venue.id}>
                {venue.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Add Staff Button */}
      {selectedVenue && (
        <div className="mb-6">
          <Dialog open={showAddUserModal} onOpenChange={setShowAddUserModal}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <span className="material-icons mr-2">person_add</span>
                Добавить бармена
              </Button>
            </DialogTrigger>
            <DialogContent aria-describedby="add-user-description">
              <DialogHeader>
                <DialogTitle>Добавить нового бармена</DialogTitle>
              </DialogHeader>
              <div id="add-user-description" className="sr-only">
                Форма для добавления нового сотрудника в систему
              </div>
              <AddUserForm 
                selectedVenue={selectedVenue}
                onSuccess={() => {
                  setShowAddUserModal(false);
                  queryClient.invalidateQueries({ queryKey: ["/api/users/venue"] });
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Staff List */}
      {selectedVenue && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Персонал {displayVenues.find(v => v.id === selectedVenue)?.name}
          </h2>
          
          {staffLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white dark:bg-gray-700 rounded-xl p-4 material-shadow">
                  <Skeleton className="h-4 w-48 mb-2" />
                  <Skeleton className="h-3 w-24" />
                </div>
              ))}
            </div>
          ) : displayStaff.length === 0 ? (
            <div className="text-center py-12">
              <span className="material-icons text-6xl text-gray-300 dark:text-gray-600 mb-4">people_outline</span>
              <p className="text-gray-500 dark:text-gray-400">В этом заведении пока нет персонала</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                Добавьте первого бармена с помощью кнопки выше
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayStaff.map((member) => (
                <div key={member.id} className="bg-white dark:bg-gray-700 rounded-xl p-4 material-shadow">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {member.fullName}
                        </h3>
                        <Badge variant={member.role === "manager" ? "default" : "secondary"}>
                          {member.role === "manager" ? "Менеджер" : "Бармен"}
                        </Badge>
                      </div>
                      <div className="space-y-1 mt-1">
                        {member.nickname && (
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            Никнейм: "{member.nickname}"
                          </p>
                        )}
                        {member.dateOfBirth && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center">
                            <span className="material-icons text-sm mr-1">cake</span>
                            {new Date(member.dateOfBirth).toLocaleDateString('ru-RU', { 
                              day: 'numeric', 
                              month: 'long' 
                            })}
                          </p>
                        )}
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Добавлен: {new Date(member.createdAt).toLocaleDateString('ru-RU')}
                        </p>
                      </div>
                    </div>
                    
                    {/* Delete Button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteUser(member.id, member.fullName)}
                      disabled={deleteUserMutation.isPending}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <span className="material-icons text-sm">person_remove</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Form for adding new user
function AddUserForm({ selectedVenue, onSuccess }: { selectedVenue: string; onSuccess: () => void }) {
  const [fullName, setFullName] = useState("");
  const [pin, setPin] = useState("");
  const [role, setRole] = useState<"bartender" | "manager">("bartender");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fullName.trim() || !pin) {
      setError("Заполните все обязательные поля");
      return;
    }

    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError("PIN-код должен состоять из 4 цифр");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          pin,
          role,
          venueId: selectedVenue,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create user");
      }

      // Reset form
      setFullName("");
      setPin("");
      setRole("bartender");
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Ошибка при создании пользователя");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
        </div>
      )}

      <div>
        <Label htmlFor="fullName">ФИО *</Label>
        <Input
          id="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Введите полное имя"
          disabled={isSubmitting}
        />
      </div>

      <div>
        <Label htmlFor="pin">PIN-код (4 цифры) *</Label>
        <Input
          id="pin"
          type="text"
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder="0000"
          disabled={isSubmitting}
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Этот PIN-код будет использоваться для входа в систему
        </p>
      </div>

      <div>
        <Label htmlFor="role">Роль</Label>
        <Select value={role} onValueChange={(value: "bartender" | "manager") => setRole(value)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bartender">Бармен</SelectItem>
            <SelectItem value="manager">Менеджер</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex space-x-2 pt-4">
        <Button type="submit" disabled={isSubmitting} className="flex-1">
          {isSubmitting ? "Добавление..." : "Добавить"}
        </Button>
        <Button 
          type="button" 
          variant="outline" 
          onClick={() => {
            setFullName("");
            setPin("");
            setRole("bartender");
            setError("");
          }}
          disabled={isSubmitting}
        >
          Очистить
        </Button>
      </div>
    </form>
  );
}