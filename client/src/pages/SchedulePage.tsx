import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Schedule } from "@shared/schema";

export function SchedulePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  
  const { data: schedules, isLoading } = useQuery<Schedule[]>({
    queryKey: ["/api/schedules/user", user?.id, currentMonth],
    enabled: !!user,
  });

  const createScheduleMutation = useMutation({
    mutationFn: async (scheduleData: any) => {
      const response = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scheduleData),
      });
      if (!response.ok) throw new Error("Failed to create schedule");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
    },
  });

  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const schedule = schedules?.find(s => s.date === date);
      
      return {
        day,
        date,
        schedule,
      };
    });
  };

  const requestDayOff = async (date: string) => {
    if (!user) return;
    
    try {
      await createScheduleMutation.mutateAsync({
        userId: user.id,
        venueId: user.venueId,
        date,
        shiftType: "requested_off",
        isApproved: false,
      });
    } catch (error) {
      console.error("Error requesting day off:", error);
    }
  };

  const scheduleWorkDay = async (date: string, userId: string) => {
    if (!user || user.role !== "manager") return;
    
    try {
      await createScheduleMutation.mutateAsync({
        userId,
        venueId: user.venueId,
        date,
        shiftType: "work",
        startTime: "18:00",
        endTime: "02:00",
        isApproved: true,
      });
    } catch (error) {
      console.error("Error scheduling work day:", error);
    }
  };

  const giveDayOff = async (date: string, userId: string) => {
    if (!user || user.role !== "manager") return;
    
    try {
      await createScheduleMutation.mutateAsync({
        userId,
        venueId: user.venueId,
        date,
        shiftType: "off",
        isApproved: true,
      });
    } catch (error) {
      console.error("Error giving day off:", error);
    }
  };

  const navigateMonth = (direction: "prev" | "next") => {
    const newDate = new Date(currentDate);
    if (direction === "prev") {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const getShiftTypeClass = (shiftType: string) => {
    switch (shiftType) {
      case "work":
        return "bg-primary-500 text-white";
      case "off":
        return "bg-green-500 text-white";
      case "requested_off":
        return "bg-orange-500 text-white";
      default:
        return "bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-500";
    }
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">График</h2>
          <div className="flex items-center space-x-2">
            <Skeleton className="w-8 h-8" />
            <Skeleton className="w-24 h-6" />
            <Skeleton className="w-8 h-8" />
          </div>
        </div>
        <Skeleton className="w-full h-64 rounded-xl" />
      </div>
    );
  }

  const calendarDays = generateCalendarDays();
  const monthNames = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ];

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">График</h2>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigateMonth("prev")}
            className="p-2"
          >
            <span className="material-icons text-gray-600 dark:text-gray-400">chevron_left</span>
          </Button>
          <span className="font-medium text-gray-900 dark:text-white min-w-[120px] text-center">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigateMonth("next")}
            className="p-2"
          >
            <span className="material-icons text-gray-600 dark:text-gray-400">chevron_right</span>
          </Button>
        </div>
      </div>

      {/* Calendar */}
      <div className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4 mb-4">
        {/* Days of Week */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((day) => (
            <div key={day} className="p-2 text-center text-sm font-medium text-gray-500 dark:text-gray-400">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => (
            <div
              key={day.day}
              className={cn(
                "min-h-[60px] p-2 rounded-lg transition-all border",
                day.schedule 
                  ? getShiftTypeClass(day.schedule.shiftType)
                  : "bg-gray-50 dark:bg-gray-600 border-gray-200 dark:border-gray-500 hover:bg-gray-100 dark:hover:bg-gray-500"
              )}
            >
              <div className="text-sm font-medium mb-1">{day.day}</div>
              
              {day.schedule ? (
                <div className="text-xs">
                  {day.schedule.shiftType === "work" ? "Работа" : 
                   day.schedule.shiftType === "off" ? "Выходной" : 
                   day.schedule.shiftType === "requested_off" ? "Заявка" : ""}
                  {day.schedule.startTime && day.schedule.endTime && (
                    <div className="mt-1">{day.schedule.startTime}-{day.schedule.endTime}</div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  {user?.role === "manager" ? (
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => scheduleWorkDay(day.date, user.id)}
                        disabled={createScheduleMutation.isPending}
                        className="text-xs bg-primary-500 text-white px-1 py-1 rounded hover:bg-primary-600 transition-colors"
                      >
                        Работа
                      </button>
                      <button
                        onClick={() => giveDayOff(day.date, user.id)}
                        disabled={createScheduleMutation.isPending}
                        className="text-xs bg-green-500 text-white px-1 py-1 rounded hover:bg-green-600 transition-colors"
                      >
                        Выходной
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => requestDayOff(day.date)}
                      disabled={createScheduleMutation.isPending}
                      className="text-xs bg-orange-500 text-white px-1 py-1 rounded hover:bg-orange-600 transition-colors w-full"
                    >
                      Запросить выходной
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="space-y-2 mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 bg-primary-500 rounded"></div>
          <span className="text-sm text-gray-600 dark:text-gray-400">Рабочая смена</span>
        </div>
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span className="text-sm text-gray-600 dark:text-gray-400">Выходной день</span>
        </div>
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 bg-orange-500 rounded"></div>
          <span className="text-sm text-gray-600 dark:text-gray-400">Запрос на выходной</span>
        </div>
      </div>

      {/* Notifications */}
      <div className="space-y-2">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <div className="flex items-start space-x-3">
            <span className="material-icons text-blue-500 text-sm mt-0.5">info</span>
            <div>
              <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Изменение графика</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                Ваш запрос на выходной одобрен барменеджером
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
