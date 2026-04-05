/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Download } from 'lucide-react';
import { format, addDays, subDays, startOfDay, isSameDay, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CC_OBJECTS, GB_OBJECTS, GB_SERVICES } from '../../constants';
import { Contract, BaseType, Client } from '../../types';
import { CustomDatePicker } from './CustomDatePicker';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ChessboardProps {
  isDarkMode: boolean;
  contracts: Contract[];
  clients: Client[];
  onNewBooking?: (objectId: string, date: Date, baseType: BaseType) => void;
  onEditContract?: (contractId: string, mode?: 'view' | 'edit') => void;
}

export default function Chessboard({ isDarkMode, contracts, clients, onNewBooking, onEditContract }: ChessboardProps) {
  const [activeBase, setActiveBase] = useState<BaseType>('chunga-changa');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const safeSelectedDate = selectedDate instanceof Date && !isNaN(selectedDate.getTime()) ? selectedDate : new Date();
  const isToday = isSameDay(safeSelectedDate, new Date());

  const hours = Array.from({ length: 24 }, (_, i) => (i + 10) % 24);

  const formatHour = (h: number) => `${h}:00`;

  const handlePrevDay = () => setSelectedDate(subDays(safeSelectedDate, 1));
  const handleNextDay = () => setSelectedDate(addDays(safeSelectedDate, 1));
  const handleToday = () => setSelectedDate(new Date());
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      // parseISO treats YYYY-MM-DD as local midnight
      setSelectedDate(parseISO(e.target.value));
    }
  };

  const dateInputRef = React.useRef<HTMLInputElement>(null);

  const openDatePicker = () => {
    setIsDatePickerOpen(prev => !prev);
  };

  const getBookingForObject = (objectId: string, date: Date, hour?: number) => {
    return contracts.flatMap(c => c.bookings).find(b => {
      if (b.objectId !== objectId) return false;
      const start = new Date(b.startTime);
      const end = new Date(b.endTime);
      
      if (hour !== undefined) {
        // Hourly check
        const checkTime = new Date(date);
        checkTime.setHours(hour, 0, 0, 0);
        return checkTime >= start && checkTime < end;
      } else {
        // Daily check
        return isSameDay(start, date) || (date > start && date < end) || isSameDay(end, date);
      }
    });
  };

  const getStatusLabel = (status: string | undefined) => {
    switch (status) {
      case 'pre_booking': return 'Предбронь';
      case 'signed_not_paid': return 'Заключён';
      case 'partial_paid': return 'Част. оплачен';
      case 'paid': return 'Оплачен';
      case 'cancelled': return 'Отменён';
      default: return 'Свободен';
    }
  };

  const handleCellClick = (objectId: string, hour?: number, mode: 'view' | 'edit' = 'edit') => {
    const booking = getBookingForObject(objectId, safeSelectedDate, hour);
    if (booking) {
      if (mode === 'view') {
        onEditContract?.(booking.contractId, 'view');
      }
    } else if (mode === 'edit') {
      const date = new Date(safeSelectedDate);
      if (hour !== undefined) date.setHours(hour, 0, 0, 0);
      onNewBooking?.(objectId, date, activeBase);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button 
              onClick={handlePrevDay}
              className={cn(
                "p-2 rounded-lg transition-all",
                isDarkMode ? "hover:bg-white/5 text-gray-400" : "hover:bg-gray-100 text-gray-600"
              )}
            >
              <ChevronLeft size={20} />
            </button>
            <h2 
              onClick={openDatePicker}
              className="text-xl font-bold min-w-[200px] text-center capitalize cursor-pointer hover:text-orange-500 transition-colors"
            >
              {format(safeSelectedDate, 'EEEE, d MMMM yyyy', { locale: ru })}
            </h2>
            <button 
              onClick={handleNextDay}
              className={cn(
                "p-2 rounded-lg transition-all",
                isDarkMode ? "hover:bg-white/5 text-gray-400" : "hover:bg-gray-100 text-gray-600"
              )}
            >
              <ChevronRight size={20} />
            </button>
          </div>
            <div className="relative">
              <button 
                onClick={openDatePicker}
                className={cn(
                  "p-2 rounded-lg transition-all flex items-center justify-center",
                  isDarkMode ? "bg-white/5 hover:bg-white/10 text-gray-400" : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                )}
              >
                <CalendarIcon size={20} />
              </button>
              <CustomDatePicker
                selectedDate={safeSelectedDate}
                onChange={setSelectedDate}
                isDarkMode={isDarkMode}
                isOpen={isDatePickerOpen}
                setIsOpen={setIsDatePickerOpen}
              />
            </div>

            {!isToday && (
              <button 
                onClick={handleToday}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-bold transition-all",
                  isDarkMode ? "bg-white/5 hover:bg-white/10 text-gray-400" : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                )}
              >
                Сегодня
              </button>
            )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-black/20 p-1 rounded-xl">
            <button
              onClick={() => setActiveBase('chunga-changa')}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                activeBase === 'chunga-changa' 
                  ? (isDarkMode ? "bg-white/10 text-white" : "bg-white text-black shadow-sm")
                  : "text-gray-500 hover:text-gray-300"
              )}
            >
              Чунга-Чанга
            </button>
            <button
              onClick={() => setActiveBase('golubaya-bukhta')}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                activeBase === 'golubaya-bukhta' 
                  ? (isDarkMode ? "bg-white/10 text-white" : "bg-white text-black shadow-sm")
                  : "text-gray-500 hover:text-gray-300"
              )}
            >
              Голубая Бухта
            </button>
          </div>
          
          <button className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
            isDarkMode ? "bg-white/5 hover:bg-white/10 text-gray-400" : "bg-gray-100 hover:bg-gray-200 text-gray-600"
          )}>
            <Download size={18} />
            Экспорт PDF
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-6 text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-400" />
          <span>Предбронь</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500" />
          <span>Заключён</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span>Оплачен</span>
        </div>
      </div>

      {/* Grid */}
      <div className={cn(
        "rounded-2xl border overflow-hidden",
        isDarkMode ? "bg-[#111111] border-white/5" : "bg-white border-gray-200 shadow-sm"
      )}>
        {activeBase === 'chunga-changa' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={cn(
                    "p-4 text-left text-[10px] uppercase tracking-wider font-semibold border-b border-r w-24",
                    isDarkMode ? "text-gray-500 border-white/5" : "text-gray-400 border-gray-100"
                  )}>Время</th>
                  {CC_OBJECTS.map(obj => (
                    <th key={obj.id} className={cn(
                      "p-4 text-center border-b border-r min-w-[120px]",
                      isDarkMode ? "border-white/5" : "border-gray-100"
                    )}>
                      <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">{obj.type === 'house' ? 'Дом' : ''}</div>
                      <div className="text-sm font-bold">{obj.name.replace('ДОМ ', '')}</div>
                      <div className="text-[10px] text-gray-600 mt-1">{obj.capacity} чел</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hours.map(h => (
                  <tr key={h} className={cn(
                    "group",
                    isDarkMode ? "hover:bg-white/[0.02]" : "hover:bg-gray-50"
                  )}>
                    <td className={cn(
                      "p-4 text-xs font-medium border-b border-r text-center",
                      isDarkMode ? "border-white/5 text-gray-400" : "border-gray-100 text-gray-500"
                    )}>
                      {formatHour(h)}
                    </td>
                    {CC_OBJECTS.map(obj => {
                      const booking = getBookingForObject(obj.id, safeSelectedDate, h);
                      const contract = booking ? contracts.find(c => c.id === booking.contractId) : null;
                      const status = contract?.status;

                      return (
                        <td key={`${obj.id}-${h}`} className={cn(
                          "p-0 border-b border-r relative h-12",
                          isDarkMode ? "border-white/5" : "border-gray-100"
                        )}>
                          <button 
                            onClick={() => !booking && handleCellClick(obj.id, h, 'edit')}
                            onDoubleClick={() => booking && handleCellClick(obj.id, h, 'view')}
                            className={cn(
                              "w-full h-full transition-all flex items-center justify-center select-none",
                              !booking && (isDarkMode ? "hover:bg-white/5" : "hover:bg-gray-50"),
                              status === 'pre_booking' && "bg-blue-500/20",
                              (status === 'signed_not_paid' || status === 'partial_paid') && "bg-orange-500/20",
                              status === 'paid' && "bg-green-500/20"
                            )}
                          >
                            {booking && (
                              <div className={cn(
                                "w-2 h-2 rounded-full",
                                status === 'pre_booking' && "bg-blue-500",
                                (status === 'signed_not_paid' || status === 'partial_paid') && "bg-orange-500",
                                status === 'paid' && "bg-green-500"
                              )} />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col">
            {/* Cottages (Daily) */}
            <div className="p-4 border-b border-white/5">
              <h3 className="text-[10px] uppercase tracking-wider text-gray-500 font-bold mb-4">Коттеджи</h3>
              <div className="grid grid-cols-11 gap-px bg-white/5 border border-white/5 rounded-xl overflow-hidden">
                {GB_OBJECTS.map(obj => {
                  const booking = getBookingForObject(obj.id, safeSelectedDate);
                  const contract = booking ? contracts.find(c => c.id === booking.contractId) : null;
                  const status = contract?.status;
                  const client = contract ? clients.find(c => c.id === contract.clientId) : null;
                  
                  return (
                    <button 
                      key={obj.id} 
                      onClick={() => !booking && handleCellClick(obj.id, undefined, 'edit')}
                      onDoubleClick={() => booking && handleCellClick(obj.id, undefined, 'view')}
                      className={cn(
                        "flex flex-col items-center justify-center min-h-[140px] p-4 transition-all group relative select-none",
                        isDarkMode ? "bg-[#0a0a0a] hover:bg-white/[0.03]" : "bg-white hover:bg-gray-50",
                        status === 'pre_booking' && "bg-blue-500/10",
                        (status === 'signed_not_paid' || status === 'partial_paid') && "bg-orange-500/10",
                        status === 'paid' && "bg-green-500/10"
                      )}
                    >
                      <div className="text-[10px] uppercase tracking-wider text-gray-500 font-black mb-1">Коттедж</div>
                      <div className="text-sm font-black mb-6">№{obj.name.replace('КОТТЕДЖ №', '')}</div>
                      
                      <div className={cn(
                        "text-[10px] font-bold uppercase tracking-widest",
                        !booking && "text-gray-600",
                        status === 'pre_booking' && "text-blue-400",
                        (status === 'signed_not_paid' || status === 'partial_paid') && "text-orange-500",
                        status === 'paid' && "text-green-500"
                      )}>
                        {booking ? getStatusLabel(status) : 'Свободен'}
                      </div>

                      {client && (
                        <div className="mt-2 text-[8px] text-gray-500 font-bold truncate w-full px-2">
                          {client.type === 'physical' ? `${client.lastName} ${client.firstName[0]}.` : client.organizationName}
                        </div>
                      )}

                      {booking && (
                        <div className={cn(
                          "absolute inset-x-0 bottom-0 h-1",
                          status === 'pre_booking' && "bg-blue-500",
                          (status === 'signed_not_paid' || status === 'partial_paid') && "bg-orange-500",
                          status === 'paid' && "bg-green-500"
                        )} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Services (Hourly) */}
            <div className="p-4">
              <h3 className="text-[10px] uppercase tracking-wider text-gray-500 font-bold mb-4 text-center">Баня и Фурако</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className={cn(
                        "p-4 text-left text-[10px] uppercase tracking-wider font-semibold border-b border-r w-24",
                        isDarkMode ? "text-gray-500 border-white/5" : "text-gray-400 border-gray-100"
                      )}>Время</th>
                      {GB_SERVICES.map(svc => (
                        <th key={svc.id} className={cn(
                          "p-4 text-center border-b border-r min-w-[200px]",
                          isDarkMode ? "border-white/5" : "border-gray-100"
                        )}>
                          <div className="text-sm font-bold">{svc.name}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {hours.map(h => (
                      <tr key={h} className={cn(
                        "group",
                        isDarkMode ? "hover:bg-white/[0.02]" : "hover:bg-gray-50"
                      )}>
                        <td className={cn(
                          "p-4 text-xs font-medium border-b border-r text-center",
                          isDarkMode ? "border-white/5 text-gray-400" : "border-gray-100 text-gray-500"
                        )}>
                          {formatHour(h)}
                        </td>
                        {GB_SERVICES.map(svc => {
                          const booking = getBookingForObject(svc.id, safeSelectedDate, h);
                          const contract = booking ? contracts.find(c => c.id === booking.contractId) : null;
                          const status = contract?.status;

                          return (
                            <td key={`${svc.id}-${h}`} className={cn(
                              "p-0 border-b border-r relative h-12",
                              isDarkMode ? "border-white/5" : "border-gray-100"
                            )}>
                              <button 
                                onClick={() => !booking && handleCellClick(svc.id, h, 'edit')}
                                onDoubleClick={() => booking && handleCellClick(svc.id, h, 'view')}
                                className={cn(
                                  "w-full h-full transition-all flex items-center justify-center select-none",
                                  !booking && (isDarkMode ? "hover:bg-white/5" : "hover:bg-gray-50"),
                                  status === 'pre_booking' && "bg-blue-500/20",
                                  (status === 'signed_not_paid' || status === 'partial_paid') && "bg-orange-500/20",
                                  status === 'paid' && "bg-green-500/20"
                                )}
                              >
                                {booking && (
                                  <div className={cn(
                                    "w-2 h-2 rounded-full",
                                    status === 'pre_booking' && "bg-blue-500",
                                    (status === 'signed_not_paid' || status === 'partial_paid') && "bg-orange-500",
                                    status === 'paid' && "bg-green-500"
                                  )} />
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
