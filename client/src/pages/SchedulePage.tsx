import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Schedule, User, Venue } from "@shared/schema";

export function SchedulePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedVenue, setSelectedVenue] = useState<string>(user?.venueId || "");
  const [selectedBartender, setSelectedBartender] = useState<string>(user?.role === "bartender" ? user.id : "all");
  const [showDayModal, setShowDayModal] = useState(false);
  const [showDayInfoModal, setShowDayInfoModal] = useState(false);
  const [modalDate, setModalDate] = useState<string>("");
  const [dayInfoDate, setDayInfoDate] = useState<string>("");
  const [shiftType, setShiftType] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");

  const deleteScheduleMutation = useMutation({
    mutationFn: async ({ userId, date }: { userId: string; date: string }) => {
      const response = await fetch(`/api/schedules/${userId}/${date}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete schedule");
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all schedule queries to force refresh
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/schedules/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/schedules/venue"] });
      
      // Clear specific cache entries
      queryClient.removeQueries({ queryKey: ["/api/schedules/user", selectedBartender, "month", currentMonth] });
      queryClient.removeQueries({ queryKey: ["/api/schedules/venue", selectedVenue, "month", currentMonth] });
      
      // Small delay to ensure data is refreshed
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/schedules"] });
      }, 100);
      
      toast({
        title: "День очищен",
        description: "Расписание на выбранный день удалено",
      });
      setShowDayModal(false);
      resetModalState();
    },
  });
  
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  
  // Загрузка данных
  const { data: venues } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
    enabled: user?.role === "manager",
  });

  const { data: bartenders } = useQuery<User[]>({
    queryKey: ["/api/users/venue", selectedVenue],
    enabled: !!selectedVenue && user?.role === "manager",
  });

  // Загрузка расписания для конкретного бармена
  const { data: schedules, isLoading } = useQuery<Schedule[]>({
    queryKey: ["/api/schedules/user", selectedBartender, "month", currentMonth],
    queryFn: async () => {
      if (!selectedBartender || selectedBartender === "all") return [];
      const response = await fetch(`/api/schedules/user/${selectedBartender}?month=${currentMonth}`);
      if (!response.ok) throw new Error('Failed to fetch schedules');
      return response.json();
    },
    enabled: !!selectedBartender && selectedBartender !== "all",
    staleTime: 0,
    gcTime: 0, // Don't cache results
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  // Загрузка общего расписания всех барменов для выбранного заведения
  const { data: allSchedules } = useQuery<Schedule[]>({
    queryKey: ["/api/schedules/venue", selectedVenue, "month", currentMonth],
    queryFn: async () => {
      if (!selectedVenue || selectedBartender !== "all") return [];
      const response = await fetch(`/api/schedules/venue/${selectedVenue}?month=${currentMonth}`);
      if (!response.ok) throw new Error('Failed to fetch venue schedules');
      return response.json();
    },
    enabled: !!selectedVenue && selectedBartender === "all",
    staleTime: 0,
    gcTime: 0, // Don't cache results
    refetchOnMount: true,
    refetchOnWindowFocus: true,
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
      // Invalidate all schedule queries to force refresh
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/schedules/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/schedules/venue"] });
      
      // Clear specific cache entries
      queryClient.removeQueries({ queryKey: ["/api/schedules/user", selectedBartender, "month", currentMonth] });
      queryClient.removeQueries({ queryKey: ["/api/schedules/venue", selectedVenue, "month", currentMonth] });
      
      // Small delay to ensure data is refreshed
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/schedules"] });
      }, 100);
      
      toast({
        title: "График обновлен",
        description: "Изменения успешно сохранены",
      });
      setShowDayModal(false);
      resetModalState();
    },
  });

  const resetModalState = () => {
    setModalDate("");
    setShiftType("");
    setStartTime("");
    setEndTime("");
  };

  const handleDayClick = (date: string) => {
    if (selectedBartender === "all") {
      // Для общего графика показываем информационное модальное окно
      setDayInfoDate(date);
      setShowDayInfoModal(true);
      return;
    }
    
    if (!selectedBartender || user?.role !== "manager") return;
    
    // Для индивидуального графика открываем редактирование
    setModalDate(date);
    const existingSchedule = schedules?.find(s => s.date === date);
    if (existingSchedule) {
      setShiftType(existingSchedule.shiftType);
      setStartTime(existingSchedule.startTime || "");
      setEndTime(existingSchedule.endTime || "");
    } else {
      resetModalState();
    }
    setShowDayModal(true);
  };

  const handleScheduleSubmit = () => {
    if (!selectedBartender || !modalDate || !shiftType) {
      toast({
        title: "Ошибка",
        description: "Заполните все обязательные поля",
        variant: "destructive",
      });
      return;
    }

    if (shiftType === "custom" && (!startTime || !endTime)) {
      toast({
        title: "Ошибка", 
        description: "Укажите время начала и окончания смены",
        variant: "destructive",
      });
      return;
    }

    const scheduleData = {
      userId: selectedBartender,
      venueId: selectedVenue,
      date: modalDate,
      shiftType,
      startTime: shiftType === "custom" ? startTime : null,
      endTime: shiftType === "custom" ? endTime : null,
      isApproved: user?.role === "manager",
    };

    createScheduleMutation.mutate(scheduleData);
  };

  const handleClearDay = () => {
    if (!selectedBartender || !modalDate || selectedBartender === "all") {
      toast({
        title: "Ошибка",
        description: "Не выбран бармен или дата",
        variant: "destructive",
      });
      return;
    }

    deleteScheduleMutation.mutate({
      userId: selectedBartender,
      date: modalDate,
    });
  };

  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = (firstDay.getDay() + 6) % 7; // Понедельник = 0
    
    const calendarDays = [];
    
    // Добавляем пустые дни для правильного позиционирования
    for (let i = 0; i < startDayOfWeek; i++) {
      calendarDays.push({
        day: null,
        date: '',
        schedule: null,
        allSchedules: [],
        isEmpty: true,
      });
    }
    
    // Создаем дни месяца
    for (let i = 1; i <= daysInMonth; i++) {
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      
      if (selectedBartender === "all") {
        // Для общего графика показываем все расписания на этот день
        const daySchedules = allSchedules?.filter((s: Schedule) => s.date === date) || [];
        calendarDays.push({
          day: i,
          date,
          schedule: null,
          allSchedules: daySchedules,
          isEmpty: false,
        });
      } else {
        // Для конкретного бармена показываем его расписание
        const schedule = schedules?.find((s: Schedule) => s.date === date);
        calendarDays.push({
          day: i,
          date,
          schedule,
          allSchedules: [],
          isEmpty: false,
        });
      }
    }
    
    return calendarDays;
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
      case "half_shift":
        return "bg-blue-500 text-white";
      case "custom":
        return "bg-purple-500 text-white";
      default:
        return "bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-500";
    }
  };

  const getShiftTypeName = (shiftType: string) => {
    switch (shiftType) {
      case "work":
        return "Работа";
      case "off":
        return "Выходной";
      case "requested_off":
        return "Заявка";
      case "half_shift":
        return "Пол смены";
      case "custom":
        return "Свое время";
      default:
        return "";
    }
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">График работы</h2>
          <div className="flex items-center space-x-2">
            <Skeleton className="w-8 h-8" />
            <Skeleton className="w-24 h-6" />
            <Skeleton className="w-8 h-8" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex gap-4">
            <Skeleton className="flex-1 h-10 rounded-lg" />
            <Skeleton className="flex-1 h-10 rounded-lg" />
          </div>
          <Skeleton className="w-full h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  // Удаляем переменную calendarDays, так как теперь используем функцию напрямую
  const monthNames = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ];

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">График работы</h2>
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

      {/* Filters for managers */}
      {user?.role === "manager" && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Заведение
            </Label>
            <Select value={selectedVenue} onValueChange={setSelectedVenue}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите заведение" />
              </SelectTrigger>
              <SelectContent>
                {venues?.map((venue) => (
                  <SelectItem key={venue.id} value={venue.id}>
                    {venue.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Бармен
            </Label>
            <Select value={selectedBartender} onValueChange={setSelectedBartender}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите бармена" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Общий график</SelectItem>
                {bartenders?.map((bartender) => (
                  <SelectItem key={bartender.id} value={bartender.id}>
                    {bartender.fullName} ({bartender.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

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
          {generateCalendarDays().map((day, index) => {
            if (day.isEmpty) {
              return <div key={`empty-${index}`} className="min-h-[60px]"></div>;
            }

            return (
              <button
                key={`day-${day.date}`}
                onClick={() => handleDayClick(day.date)}
                disabled={!selectedBartender || (selectedBartender !== "all" && user?.role !== "manager")}
                className={cn(
                  "min-h-[60px] p-2 rounded-lg transition-all border bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600",
                  "hover:bg-gray-50 dark:hover:bg-gray-600",
                  selectedBartender && (selectedBartender === "all" || user?.role === "manager") 
                    ? "cursor-pointer" 
                    : "cursor-not-allowed opacity-50"
                )}
              >
                <div className="text-sm font-medium mb-1 text-gray-900 dark:text-white">{day.day}</div>
                
                {/* Для конкретного бармена */}
                {day.schedule ? (
                  <div className="text-xs text-gray-700 dark:text-gray-300">
                    {bartenders?.find(b => b.id === selectedBartender)?.fullName || 'Бармен'}
                    {day.schedule.startTime && day.schedule.endTime && (
                      <div className="mt-1 text-xs text-gray-500">{day.schedule.startTime}-{day.schedule.endTime}</div>
                    )}
                  </div>
                ) : selectedBartender === "all" && day.allSchedules && day.allSchedules.length > 0 ? (
                  /* Для общего графика - показываем только полные имена работающих барменов */
                  <div className="text-xs overflow-hidden space-y-1">
                    {day.allSchedules.map((schedule: Schedule, schedIndex: number) => {
                      const bartender = bartenders?.find(b => b.id === schedule.userId);
                      const displayName = bartender?.fullName || 'Бармен';
                      return (
                        <div key={`${day.date}-${schedIndex}`} className="truncate leading-tight text-gray-700 dark:text-gray-300 font-medium">
                          {displayName}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-gray-400">
                    {user?.role === "manager" && selectedBartender && selectedBartender !== "all" ? "Нажмите для настройки" : ""}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend - показываем только для общего графика */}
      {selectedBartender === "all" && (
        <div className="bg-white dark:bg-gray-700 rounded-xl material-shadow p-4 mb-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Обозначения статусов смен:</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded bg-green-500"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">Рабочий день</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded bg-red-500"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">Выходной</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded bg-orange-500"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">Пол смены</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded bg-blue-500"></div>
              <span className="text-xs text-gray-700 dark:text-gray-300">Указанное время</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            * В ячейках календаря отображаются только имена работающих барменов
          </p>
        </div>
      )}

      {/* Day Schedule Modal */}
      <Popover open={showDayModal} onOpenChange={setShowDayModal}>
        <PopoverTrigger asChild>
          <div className="hidden" />
        </PopoverTrigger>
        <PopoverContent className="w-80">
          <div className="space-y-4">
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              График на {modalDate}
            </div>
            
            <div>
              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Статус дня
              </Label>
              <Select value={shiftType} onValueChange={setShiftType}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите статус" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="work">Рабочий день</SelectItem>
                  <SelectItem value="off">Выходной</SelectItem>
                  <SelectItem value="half_shift">Пол смены</SelectItem>
                  <SelectItem value="custom">Указать время</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {shiftType === "custom" && (
              <>
                <div>
                  <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    Время начала
                  </Label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    Время окончания
                  </Label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              {/* Показать кнопку очистки если есть существующее расписание */}
              {schedules?.some(s => s.date === modalDate) && (
                <Button
                  variant="destructive"
                  onClick={handleClearDay}
                  disabled={deleteScheduleMutation.isPending}
                  className="w-full"
                >
                  {deleteScheduleMutation.isPending ? "Очистка..." : "Очистить день"}
                </Button>
              )}
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowDayModal(false)}
                  className="flex-1"
                >
                  Отмена
                </Button>
                <Button
                  onClick={handleScheduleSubmit}
                  disabled={createScheduleMutation.isPending}
                  className="flex-1 bg-primary-500 hover:bg-primary-600"
                >
                  {createScheduleMutation.isPending ? "Сохранение..." : "Сохранить"}
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Модальное окно с информацией о дне (для общего графика) */}
      <Dialog open={showDayInfoModal} onOpenChange={setShowDayInfoModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>График на {dayInfoDate ? new Date(dayInfoDate + 'T00:00:00').toLocaleDateString('ru-RU', { 
              day: 'numeric', 
              month: 'long',
              weekday: 'long'
            }) : ''}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {dayInfoDate && allSchedules && allSchedules.filter(s => s.date === dayInfoDate).length > 0 ? (
              allSchedules
                .filter(s => s.date === dayInfoDate)
                .map((schedule: Schedule, index: number) => {
                  const bartender = bartenders?.find(b => b.id === schedule.userId);
                  return (
                    <div key={`${schedule.id}-${index}`} className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                      <div className="font-medium text-lg">{bartender?.fullName || 'Неизвестный бармен'}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Статус: <span className="font-medium">{getShiftTypeName(schedule.shiftType)}</span>
                      </div>
                      {schedule.startTime && schedule.endTime && (
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          Время: {schedule.startTime} - {schedule.endTime}
                        </div>
                      )}
                      {schedule.shiftType === "half_shift" && (
                        <div className="text-sm text-orange-600 dark:text-orange-400">
                          Сокращенная смена
                        </div>
                      )}
                    </div>
                  );
                })
            ) : (
              <div className="text-center text-gray-500 dark:text-gray-400 py-4">
                На этот день никто не работает
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}