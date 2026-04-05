/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bell, AlertTriangle, X, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { format, isToday, isTomorrow, parseISO, addHours } from 'date-fns';
import { ru } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Contract, Client } from '../../types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface NotificationCenterProps {
  isDarkMode: boolean;
  contracts: Contract[];
  clients: Client[];
  isOpen: boolean;
  onClose: () => void;
  onUpdateContract?: (contract: Contract) => void;
  onDeleteContract?: (contractId: string) => void;
}

export default function NotificationCenter({ 
  isDarkMode, 
  contracts, 
  clients, 
  isOpen, 
  onClose,
  onUpdateContract,
  onDeleteContract
}: NotificationCenterProps) {
  const alerts = contracts.reduce((acc, contract) => {
    // 1. Pre-booking reminder
    if (contract.status === 'pre_booking' && contract.nextReminderAt) {
      if (new Date() >= new Date(contract.nextReminderAt)) {
        acc.push({
          id: contract.id,
          contractId: contract.id,
          title: 'Предбронь: Истекает время',
          message: `Предбронь №${contract.number} не переведена в статус "Оплачен".`,
          type: 'pre_booking' as const,
          date: new Date().toISOString(),
          contract
        });
        return acc; // Skip payment alert if it's a pre-booking alert
      }
    }

    // 2. Payment reminder
    if (contract.status !== 'paid' && contract.remainder > 0 && contract.status !== 'pre_booking') {
      const hasUpcomingBooking = contract.bookings.some(booking => {
        const startDate = parseISO(booking.startTime);
        return isToday(startDate) || isTomorrow(startDate);
      });

      if (hasUpcomingBooking) {
        const client = clients.find(c => c.id === contract.clientId);
        const clientName = client ? (client.type === 'physical' ? `${client.lastName} ${client.firstName}` : client.organizationName) : 'Неизвестный клиент';
        
        acc.push({
          id: contract.id,
          contractId: contract.id,
          title: 'Оранжевый алерт: Оплата',
          message: `Договор №${contract.number} (${clientName}). Остаток: ${contract.remainder.toLocaleString()} ₽. Заезд скоро!`,
          type: 'payment' as const,
          date: new Date().toISOString(),
          contract
        });
      }
    }

    return acc;
  }, [] as Array<{
    id: string;
    contractId: string;
    title: string;
    message: string;
    type: 'payment' | 'pre_booking';
    date: string;
    contract: Contract;
  }>);

  const handleSnooze = (contract: Contract, hours: number) => {
    if (onUpdateContract) {
      onUpdateContract({
        ...contract,
        nextReminderAt: addHours(new Date(), hours).toISOString()
      });
    }
  };

  const handleDelete = (contractId: string) => {
    if (onDeleteContract) {
      onDeleteContract(contractId);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={cn(
      "absolute top-full right-0 mt-4 w-96 rounded-3xl border shadow-2xl z-[200] overflow-hidden animate-in slide-in-from-top-2 duration-200",
      isDarkMode ? "bg-[#111111] border-white/10" : "bg-white border-gray-200"
    )}>
      <div className="p-6 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell size={18} className="text-orange-500" />
          <h3 className="font-bold">Уведомления</h3>
          {alerts.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-orange-500 text-black text-[10px] font-bold">
              {alerts.length}
            </span>
          )}
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/5 text-gray-500">
          <X size={18} />
        </button>
      </div>

      <div className="max-h-[400px] overflow-y-auto p-4 space-y-3">
        {alerts.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-500 mx-auto">
              <CheckCircle2 size={24} />
            </div>
            <p className="text-sm text-gray-500 font-medium">Все оплаты под контролем</p>
          </div>
        ) : (
          alerts.map(alert => (
            <div 
              key={alert.id}
              className={cn(
                "p-4 rounded-2xl border flex flex-col gap-3 transition-all hover:scale-[1.02]",
                isDarkMode ? "bg-orange-500/5 border-orange-500/10" : "bg-orange-50 border-orange-100"
              )}
            >
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex shrink-0 items-center justify-center text-orange-500">
                  <AlertTriangle size={20} />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-bold text-orange-500 uppercase tracking-wider">{alert.title}</div>
                  <p className="text-sm font-medium leading-tight">{alert.message}</p>
                  <div className="text-[10px] text-gray-500 font-bold uppercase mt-2">
                    {format(new Date(), 'HH:mm, d MMMM', { locale: ru })}
                  </div>
                </div>
              </div>
              
              {alert.type === 'pre_booking' && (
                <div className="flex items-center gap-2 mt-2 pt-3 border-t border-orange-500/10">
                  <button 
                    onClick={() => handleSnooze(alert.contract, 6)}
                    className={cn(
                      "flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 transition-colors",
                      isDarkMode ? "bg-white/5 hover:bg-white/10 text-gray-300" : "bg-orange-500/10 hover:bg-orange-500/20 text-orange-700"
                    )}
                  >
                    <Clock size={12} />
                    +6 часов
                  </button>
                  <button 
                    onClick={() => handleSnooze(alert.contract, 24)}
                    className={cn(
                      "flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1 transition-colors",
                      isDarkMode ? "bg-white/5 hover:bg-white/10 text-gray-300" : "bg-orange-500/10 hover:bg-orange-500/20 text-orange-700"
                    )}
                  >
                    <Clock size={12} />
                    +24 часа
                  </button>
                  <button 
                    onClick={() => handleDelete(alert.contractId)}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors",
                      isDarkMode ? "bg-red-500/10 hover:bg-red-500/20 text-red-400" : "bg-red-50 hover:bg-red-100 text-red-500"
                    )}
                    title="Удалить предбронь"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {alerts.length > 0 && (
        <div className="p-4 border-t border-white/5">
          <button className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-widest transition-all">
            Показать все
          </button>
        </div>
      )}
    </div>
  );
}
