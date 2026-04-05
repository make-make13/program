/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Search, Filter, MoreVertical, Ban, User, Building2, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Client, ClientType } from '../../types';
import ClientModal from './ClientModal';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ClientsProps {
  isDarkMode: boolean;
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
}

export default function Clients({ isDarkMode, clients, setClients }: ClientsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [filter, setFilter] = useState<'all' | 'physical' | 'legal' | 'blacklist'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredClients = clients.filter(client => {
    const matchesSearch = 
      (client.type === 'physical' ? `${client.lastName} ${client.firstName}` : client.organizationName)
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      client.phone.includes(searchQuery);
    
    const matchesFilter = 
      filter === 'all' || 
      (filter === 'physical' && client.type === 'physical') ||
      (filter === 'legal' && client.type === 'legal') ||
      (filter === 'blacklist' && client.isBlacklisted);

    return matchesSearch && matchesFilter;
  });

  const handleAddClient = () => {
    setEditingClient(null);
    setModalMode('create');
    setIsModalOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setEditingClient(client);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleViewClient = (client: Client) => {
    setEditingClient(client);
    setModalMode('view');
    setIsModalOpen(true);
  };

  const handleSaveClient = (client: Client) => {
    if (editingClient) {
      setClients(prev => prev.map(c => c.id === client.id ? client : c));
    } else {
      setClients(prev => [...prev, client]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Клиенты</h2>
        <button 
          onClick={handleAddClient}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
            isDarkMode ? "bg-[#f59e0b] text-black hover:bg-[#d97706]" : "bg-orange-500 text-white hover:bg-orange-600"
          )}
        >
          <Plus size={18} />
          Добавить клиента
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Поиск по имени, телефону, email, паспорту..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={cn(
              "w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all",
              isDarkMode ? "bg-white/5 focus:bg-white/10 border-white/10" : "bg-white border-gray-200 shadow-sm"
            )}
          />
        </div>
        
        <div className="flex items-center gap-2 bg-black/20 p-1 rounded-xl">
          {[
            { id: 'all', label: 'Все' },
            { id: 'physical', label: 'Физлица' },
            { id: 'legal', label: 'Юрлица' },
            { id: 'blacklist', label: 'Чёрный список', icon: Ban },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilter(item.id as any)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                filter === item.id 
                  ? (isDarkMode ? "bg-white/10 text-white" : "bg-white text-black shadow-sm")
                  : "text-gray-500 hover:text-gray-300"
              )}
            >
              {item.icon && <item.icon size={14} className={item.id === 'blacklist' ? 'text-red-500' : ''} />}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className={cn(
        "rounded-2xl border overflow-hidden",
        isDarkMode ? "bg-[#111111] border-white/5" : "bg-white border-gray-200 shadow-sm"
      )}>
        {filteredClients.length > 0 ? (
          <table className="w-full border-collapse">
            <thead>
              <tr className={cn(
                "text-left text-[10px] uppercase tracking-wider font-bold",
                isDarkMode ? "text-gray-500 bg-white/[0.02]" : "text-gray-400 bg-gray-50"
              )}>
                <th className="p-4 border-b border-white/5">Тип</th>
                <th className="p-4 border-b border-white/5">Имя / Организация</th>
                <th className="p-4 border-b border-white/5">Контакты</th>
                <th className="p-4 border-b border-white/5">Адрес</th>
                <th className="p-4 border-b border-white/5 text-right">Статус</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.map(client => (
                <tr 
                  key={client.id} 
                  onDoubleClick={() => handleViewClient(client)}
                  className={cn(
                  "group transition-colors cursor-pointer",
                  isDarkMode ? "hover:bg-white/[0.02] border-white/5" : "hover:bg-gray-50 border-gray-100",
                  "border-b last:border-0"
                )}>
                  <td className="p-4">
                    {client.type === 'physical' ? (
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
                        <User size={18} />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500">
                        <Building2 size={18} />
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="font-bold">
                      {client.type === 'physical' 
                        ? `${client.lastName} ${client.firstName} ${client.middleName || ''}`
                        : client.organizationName}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {client.type === 'physical' ? `Паспорт: ${client.passportSeries} ${client.passportNumber}` : `ИНН: ${client.inn}`}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm">{client.phone}</div>
                    <div className="text-xs text-gray-500">{client.email || '—'}</div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm line-clamp-2 text-gray-600 dark:text-gray-400">
                      {client.type === 'physical' ? (client.registrationAddress || '—') : (client.legalAddress || '—')}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    {client.isBlacklisted ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-500/10 text-red-500 text-[10px] font-bold uppercase">
                        <Ban size={12} />
                        Чёрный список
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-md bg-green-500/10 text-green-500 text-[10px] font-bold uppercase">
                        Активен
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-20 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-gray-600">
              <Users size={32} />
            </div>
            <div>
              <h3 className="text-lg font-bold">Клиентов пока нет.</h3>
              <p className="text-gray-500 text-sm">Добавьте первого клиента для начала работы.</p>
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
        <ClientModal 
          isDarkMode={isDarkMode} 
          onClose={() => setIsModalOpen(false)} 
          onSave={handleSaveClient}
          initialData={editingClient}
          mode={modalMode}
          setMode={setModalMode}
        />
      )}
    </div>
  );
}
