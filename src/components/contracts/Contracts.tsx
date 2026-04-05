/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Plus, Search, Filter, MoreVertical, Calendar, FileText, CheckCircle2, Clock, AlertCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Contract, Client, Settings, ContractStatus, BaseType } from '../../types';
import ContractModal from './ContractModal';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ContractsProps {
  isDarkMode: boolean;
  contracts: Contract[];
  setContracts: React.Dispatch<React.SetStateAction<Contract[]>>;
  clients: Client[];
  settings: Settings;
}

export default function Contracts({ isDarkMode, contracts, setContracts, clients, settings }: ContractsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('edit');
  const [statusFilter, setStatusFilter] = useState<ContractStatus | 'all'>('all');
  const [baseFilter, setBaseFilter] = useState<BaseType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const dateToRef = useRef<HTMLInputElement>(null);

  const handleDateChange = (value: string, setter: (v: string) => void, nextRef?: React.RefObject<HTMLInputElement | null>) => {
    const digits = value.replace(/\D/g, '');
    let masked = '';
    if (digits.length > 0) {
      masked = digits.substring(0, 2);
      if (digits.length > 2) {
        masked += '.' + digits.substring(2, 4);
        if (digits.length > 4) {
          masked += '.' + digits.substring(4, 8);
        }
      }
    }
    setter(masked);
    if (masked.length === 10 && nextRef?.current) {
      nextRef.current.focus();
    }
  };

  const toIsoDate = (displayDate: string) => {
    if (!displayDate || displayDate.length !== 10) return '';
    const [d, m, y] = displayDate.split('.');
    return `${y}-${m}-${d}`;
  };

  const getStatusIcon = (status: ContractStatus) => {
    switch (status) {
      case 'pre_booking': return <Clock size={14} className="text-blue-400" />;
      case 'signed_not_paid': return <AlertCircle size={14} className="text-orange-500" />;
      case 'partial_paid': return <Clock size={14} className="text-yellow-500" />;
      case 'paid': return <CheckCircle2 size={14} className="text-green-500" />;
      case 'cancelled': return <XCircle size={14} className="text-red-500" />;
    }
  };

  const getStatusLabel = (status: ContractStatus) => {
    switch (status) {
      case 'pre_booking': return 'Предбронь';
      case 'signed_not_paid': return 'Не оплачен';
      case 'partial_paid': return 'Частично оплачен';
      case 'paid': return 'Оплачен';
      case 'cancelled': return 'Аннулирован';
    }
  };

  const filteredContracts = contracts.filter(contract => {
    const client = clients.find(c => c.id === contract.clientId);
    const clientName = client 
      ? (client.type === 'physical' ? `${client.lastName} ${client.firstName}` : client.organizationName)
      : '';
    
    const matchesSearch = 
      contract.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      clientName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || contract.status === statusFilter;
    const matchesBase = baseFilter === 'all' || contract.baseType === baseFilter;

    const matchesDate = (() => {
      if (!dateFrom && !dateTo) return true;
      return contract.bookings.some(booking => {
        const start = booking.startTime.split('T')[0];
        const end = booking.endTime.split('T')[0];
        const from = toIsoDate(dateFrom) || '0000-00-00';
        const to = toIsoDate(dateTo) || '9999-99-99';
        return start <= to && end >= from;
      });
    })();

    return matchesSearch && matchesStatus && matchesBase && matchesDate;
  });

  const handleAddContract = () => {
    setEditingContract(null);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleEditContract = (contract: Contract, mode: 'view' | 'edit' = 'view') => {
    setEditingContract(contract);
    setModalMode(mode);
    setIsModalOpen(true);
  };

  const handleSaveContract = (contract: Contract) => {
    if (editingContract) {
      setContracts(prev => prev.map(c => c.id === contract.id ? contract : c));
    } else {
      setContracts(prev => [...prev, contract]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Договоры</h2>
        <button 
          onClick={handleAddContract}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
            isDarkMode ? "bg-[#f59e0b] text-black hover:bg-[#d97706]" : "bg-orange-500 text-white hover:bg-orange-600"
          )}
        >
          <Plus size={18} />
          Новый договор
        </button>
      </div>

      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Поиск по ФИО, телефону, номеру договора..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={cn(
              "w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all",
              isDarkMode ? "bg-white/5 focus:bg-white/10 border-white/10" : "bg-white border-gray-200 shadow-sm"
            )}
          />
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: 'Все' },
              { id: 'signed_not_paid', label: 'Не оплачен' },
              { id: 'partial_paid', label: 'Частичная предоплата' },
              { id: 'paid', label: 'Оплачен' },
              { id: 'cancelled', label: 'Аннулирован' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setStatusFilter(item.id as any)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-medium transition-all",
                  statusFilter === item.id 
                    ? (isDarkMode ? "bg-[#f59e0b] text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]" : "bg-orange-500 text-white shadow-sm")
                    : (isDarkMode ? "bg-white/5 text-gray-400 hover:text-gray-200" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="w-px h-6 bg-white/10 mx-2" />

          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: 'Все базы' },
              { id: 'chunga-changa', label: 'Чунга-Чанга', color: 'bg-orange-500' },
              { id: 'golubaya-bukhta', label: 'Голубая Бухта', color: 'bg-blue-500' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setBaseFilter(item.id as any)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                  baseFilter === item.id 
                    ? (isDarkMode ? "bg-[#f59e0b] text-black shadow-[0_0_15px_rgba(245,158,11,0.3)]" : "bg-orange-500 text-white shadow-sm")
                    : (isDarkMode ? "bg-white/5 text-gray-400 hover:text-gray-200" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                )}
              >
                {item.color && <div className={cn("w-2 h-2 rounded-full", item.color)} />}
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>Период заселения:</span>
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all",
              isDarkMode ? "bg-black/40 border-white/10 focus-within:border-orange-500/50" : "bg-white border-gray-200"
            )}>
              <Calendar size={14} className="text-gray-500" />
              <span className="text-xs text-gray-500">с</span>
              <input 
                type="text" 
                placeholder="ДД.ММ.ГГГГ"
                value={dateFrom}
                onChange={(e) => handleDateChange(e.target.value, setDateFrom, dateToRef)}
                maxLength={10}
                className="bg-transparent border-none outline-none text-gray-300 text-sm w-24 placeholder:text-gray-600"
              />
            </div>
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all",
              isDarkMode ? "bg-black/40 border-white/10 focus-within:border-orange-500/50" : "bg-white border-gray-200"
            )}>
              <Calendar size={14} className="text-gray-500" />
              <span className="text-xs text-gray-500">по</span>
              <input 
                type="text" 
                ref={dateToRef}
                placeholder="ДД.ММ.ГГГГ"
                value={dateTo}
                onChange={(e) => handleDateChange(e.target.value, setDateTo)}
                maxLength={10}
                className="bg-transparent border-none outline-none text-gray-300 text-sm w-24 placeholder:text-gray-600"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button 
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 transition-colors"
                title="Очистить фильтр"
              >
                <XCircle size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={cn(
        "rounded-2xl border overflow-hidden",
        isDarkMode ? "bg-[#111111] border-white/5" : "bg-white border-gray-200 shadow-sm"
      )}>
        {filteredContracts.length > 0 ? (
          <table className="w-full border-collapse">
            <thead>
              <tr className={cn(
                "text-left text-[10px] uppercase tracking-wider font-bold",
                isDarkMode ? "text-gray-500 bg-white/[0.02]" : "text-gray-400 bg-gray-50"
              )}>
                <th className="p-4 border-b border-white/5">№ Договора</th>
                <th className="p-4 border-b border-white/5">Клиент</th>
                <th className="p-4 border-b border-white/5">База</th>
                <th className="p-4 border-b border-white/5">Финансы</th>
                <th className="p-4 border-b border-white/5">Статус</th>
              </tr>
            </thead>
            <tbody>
              {filteredContracts.map(contract => {
                const client = clients.find(c => c.id === contract.clientId);
                return (
                  <tr key={contract.id} 
                    onDoubleClick={() => handleEditContract(contract, 'view')}
                    className={cn(
                      "group transition-colors cursor-pointer select-none",
                      isDarkMode ? "hover:bg-white/[0.02] border-white/5" : "hover:bg-gray-50 border-gray-100",
                      "border-b last:border-0"
                    )}
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-500">
                          <FileText size={18} />
                        </div>
                        <div className="font-bold text-orange-500">{contract.number}</div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold">
                        {client 
                          ? (client.type === 'physical' ? `${client.lastName} ${client.firstName}` : client.organizationName)
                          : 'Неизвестный клиент'}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {format(new Date(contract.dateSigned), 'd MMMM yyyy', { locale: ru })}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          contract.baseType === 'chunga-changa' ? "bg-orange-500" : "bg-blue-500"
                        )} />
                        <span className="text-sm">{contract.baseType === 'chunga-changa' ? 'Чунга-Чанга' : 'Голубая Бухта'}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold">{contract.totalAmount.toLocaleString()} ₽</div>
                      <div className="text-xs text-gray-500">Остаток: {contract.remainder.toLocaleString()} ₽</div>
                    </td>
                    <td className="p-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold uppercase",
                        contract.status === 'paid' ? "bg-green-500/10 text-green-500" :
                        contract.status === 'cancelled' ? "bg-red-500/10 text-red-500" :
                        contract.status === 'signed_not_paid' ? "bg-orange-500/10 text-orange-500" :
                        "bg-blue-500/10 text-blue-500"
                      )}>
                        {getStatusIcon(contract.status)}
                        {getStatusLabel(contract.status)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-20 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-gray-600">
              <FileText size={32} />
            </div>
            <div>
              <h3 className="text-lg font-bold">Договоров пока нет.</h3>
              <p className="text-gray-500 text-sm">Создайте первый договор.</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>Страница 1 из 1</span>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1.5 rounded-lg hover:bg-white/5 disabled:opacity-50" disabled>Назад</button>
          <button className="px-3 py-1.5 rounded-lg hover:bg-white/5 disabled:opacity-50" disabled>Вперёд</button>
        </div>
      </div>

      {isModalOpen && (
        <ContractModal 
          isOpen={isModalOpen}
          isDarkMode={isDarkMode} 
          onClose={() => setIsModalOpen(false)} 
          onSave={handleSaveContract}
          initialData={editingContract}
          initialMode={modalMode}
          clients={clients}
          settings={settings}
          contracts={contracts}
        />
      )}
    </div>
  );
}
