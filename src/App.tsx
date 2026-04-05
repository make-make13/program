/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Grid3X3, 
  Users, 
  FileText, 
  Settings as SettingsIcon, 
  Bell, 
  Sun, 
  Moon, 
  Search,
  ChevronRight,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { addDays, format } from 'date-fns';

import Chessboard from './components/chessboard/Chessboard';
import ClientsView from './components/clients/Clients';
import ContractsView from './components/contracts/Contracts';
import SettingsView from './components/settings/SettingsView';
import NotificationCenter from './components/ui/NotificationCenter';
import ContractModal from './components/contracts/ContractModal';
import PreBookingModal from './components/contracts/PreBookingModal';
import { Client, Contract, Settings, View, BaseType } from './types';
import { INITIAL_SETTINGS } from './constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MOCK_CLIENTS: Client[] = [
  {
    id: '1',
    type: 'physical',
    firstName: 'Иван',
    lastName: 'Иванов',
    middleName: 'Иванович',
    phone: '+7 (999) 123-45-67',
    email: 'ivan@example.com',
    passportSeries: '1234',
    passportNumber: '567890',
    passportIssuedBy: 'УВД г. Москвы',
    passportIssueDate: '2010-05-15',
    registrationAddress: 'г. Москва, ул. Ленина, д. 1, кв. 10',
    birthDate: '1985-08-20',
    isBlacklisted: false,
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    type: 'legal',
    organizationName: 'ООО "Вектор"',
    inn: '7701234567',
    kpp: '770101001',
    ogrn: '1027700123456',
    legalAddress: 'г. Москва, ул. Пушкина, д. 10',
    bankName: 'ПАО Сбербанк',
    bik: '044525225',
    bankAccount: '40702810123456789012',
    contactPerson: 'Петров Петр Петрович',
    phone: '+7 (495) 765-43-21',
    email: 'info@vector.ru',
    isBlacklisted: true,
    createdAt: new Date().toISOString()
  }
];

const MOCK_CONTRACTS: Contract[] = [
  {
    id: '1',
    number: 'ГБ-2024-001',
    clientId: '1',
    baseType: 'golubaya-bukhta',
    status: 'signed_not_paid',
    totalAmount: 45000,
    prepayment: 15000,
    remainder: 30000,
    dateSigned: format(new Date(), 'yyyy-MM-dd'),
    guestsCount: 4,
    bookings: [
      {
        id: 'b1',
        contractId: '1',
        objectId: 'gb-cottage-1',
        baseType: 'golubaya-bukhta',
        startTime: format(addDays(new Date(), 1), "yyyy-MM-dd'T'17:00:00"),
        endTime: format(addDays(new Date(), 3), "yyyy-MM-dd'T'14:00:00"),
        type: 'main',
        price: 45000
      }
    ],
    createdAt: new Date().toISOString()
  }
];

export default function App() {
  const [currentView, setCurrentView] = useState<View>('chessboard');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [clients, setClients] = useState<Client[]>(MOCK_CLIENTS);
  const [contracts, setContracts] = useState<Contract[]>(MOCK_CONTRACTS);
  const [settings, setSettings] = useState<Settings>(INITIAL_SETTINGS);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const activeAlertsCount = contracts.filter(contract => {
    if (contract.status === 'pre_booking') {
      if (contract.nextReminderAt) {
        return new Date() >= new Date(contract.nextReminderAt);
      }
      return false;
    }
    if (contract.status === 'paid' || contract.remainder <= 0) return false;
    return contract.bookings.some(booking => {
      const startDate = new Date(booking.startTime);
      const today = new Date();
      const tomorrow = addDays(today, 1);
      return format(startDate, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd') || 
             format(startDate, 'yyyy-MM-dd') === format(tomorrow, 'yyyy-MM-dd');
    });
  }).length;

  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isPreBookingModalOpen, setIsPreBookingModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('edit');
  const [prefilledBooking, setPrefilledBooking] = useState<{ objectId: string; date: Date; baseType: BaseType } | null>(null);

  const handleNewBooking = (objectId: string, date: Date, baseType: BaseType) => {
    setPrefilledBooking({ objectId, date, baseType });
    setEditingContract(null);
    setModalMode('edit');
    setIsPreBookingModalOpen(true);
  };

  const handleEditContract = (contractId: string, mode: 'view' | 'edit' = 'view') => {
    const contract = contracts.find(c => c.id === contractId);
    if (contract) {
      setEditingContract(contract);
      setPrefilledBooking(null);
      setModalMode(mode);
      setIsContractModalOpen(true);
    }
  };

  const handleSaveContract = (contract: Contract) => {
    if (editingContract) {
      setContracts(prev => prev.map(c => c.id === contract.id ? contract : c));
    } else {
      setContracts(prev => [...prev, contract]);
    }
    setIsContractModalOpen(false);
  };

  const handleUpdateContract = (contract: Contract) => {
    setContracts(prev => prev.map(c => c.id === contract.id ? contract : c));
  };

  const handleDeleteContract = (contractId: string) => {
    setContracts(prev => prev.filter(c => c.id !== contractId));
  };

  const renderView = () => {
    switch (currentView) {
      case 'chessboard':
        return (
          <Chessboard 
            isDarkMode={isDarkMode} 
            contracts={contracts} 
            clients={clients} 
            onNewBooking={handleNewBooking}
            onEditContract={handleEditContract}
          />
        );
      case 'clients':
        return <ClientsView isDarkMode={isDarkMode} clients={clients} setClients={setClients} />;
      case 'contracts':
        return (
          <ContractsView 
            isDarkMode={isDarkMode} 
            contracts={contracts} 
            setContracts={setContracts} 
            clients={clients} 
            settings={settings} 
          />
        );
      case 'settings':
        return <SettingsView isDarkMode={isDarkMode} settings={settings} setSettings={setSettings} />;
      default:
        return (
          <Chessboard 
            isDarkMode={isDarkMode} 
            contracts={contracts} 
            clients={clients} 
            onNewBooking={handleNewBooking}
            onEditContract={handleEditContract}
          />
        );
    }
  };

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-300 font-sans",
      isDarkMode ? "bg-[#050505] text-white" : "bg-gray-50 text-gray-900"
    )}>
      {/* Header */}
      <header className={cn(
        "sticky top-0 z-50 border-b backdrop-blur-md",
        isDarkMode ? "bg-[#050505]/80 border-white/5" : "bg-white/80 border-gray-200"
      )}>
        <div className={cn(
          "mx-auto px-6 h-20 flex items-center justify-between transition-all duration-300",
          currentView === 'chessboard' ? "max-w-full" : "max-w-[1600px]"
        )}>
          <div className="flex items-center gap-12">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
                <LayoutDashboard className="text-white" size={24} />
              </div>
              <h1 className="text-xl font-bold tracking-tight">Chess CRM</h1>
            </div>

            <nav className="flex items-center gap-1">
              {[
                { id: 'chessboard' as View, label: 'Шахматка', icon: Grid3X3 },
                { id: 'clients' as View, label: 'Клиенты', icon: Users },
                { id: 'contracts' as View, label: 'Договоры', icon: FileText },
                { id: 'settings' as View, label: 'Настройки', icon: SettingsIcon },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                    currentView === item.id 
                      ? (isDarkMode ? "bg-white/10 text-white" : "bg-orange-500 text-white shadow-md shadow-orange-500/20")
                      : "text-gray-500 hover:text-gray-300"
                  )}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="Быстрый поиск..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={cn(
                  "pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none border transition-all w-64",
                  isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-100 border-gray-200 focus:border-orange-500"
                )}
              />
            </div>

            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className={cn(
                  "p-2.5 rounded-xl border transition-all relative",
                  isDarkMode ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-white border-gray-200 hover:bg-gray-50"
                )}
              >
                <Bell size={20} className="text-gray-500" />
                {activeAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange-500 text-black text-[10px] font-bold flex items-center justify-center border-2 border-[#050505]">
                    {activeAlertsCount}
                  </span>
                )}
              </button>
              <NotificationCenter 
                isDarkMode={isDarkMode} 
                contracts={contracts} 
                clients={clients} 
                isOpen={isNotificationsOpen} 
                onClose={() => setIsNotificationsOpen(false)} 
                onUpdateContract={handleUpdateContract}
                onDeleteContract={handleDeleteContract}
              />
            </div>

            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={cn(
                "p-2.5 rounded-xl border transition-all",
                isDarkMode ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-white border-gray-200 hover:bg-gray-50"
              )}
            >
              {isDarkMode ? <Sun size={20} className="text-orange-500" /> : <Moon size={20} className="text-gray-500" />}
            </button>

            <div className="flex items-center gap-3 pl-4 border-l border-white/5">
              <div className="text-right">
                <div className="text-xs font-bold">make.happy13</div>
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Менеджер</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center font-bold text-white shadow-lg shadow-orange-500/20">
                MH
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={cn(
        "mx-auto px-6 py-8 transition-all duration-300",
        currentView === 'chessboard' ? "max-w-full" : "max-w-[1600px]"
      )}>
        <motion.div
          key={currentView}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {renderView()}
        </motion.div>
      </main>

      {isPreBookingModalOpen && (
        <PreBookingModal
          isOpen={isPreBookingModalOpen}
          isDarkMode={isDarkMode}
          onClose={() => setIsPreBookingModalOpen(false)}
          onSave={(contract) => {
            handleSaveContract(contract);
            setIsPreBookingModalOpen(false);
          }}
          onOpenContract={() => {
            setIsPreBookingModalOpen(false);
            setModalMode('edit');
            setIsContractModalOpen(true);
          }}
          prefilledBooking={prefilledBooking}
        />
      )}

      {isContractModalOpen && (
        <ContractModal
          isOpen={isContractModalOpen}
          onClose={() => setIsContractModalOpen(false)}
          onSave={handleSaveContract}
          clients={clients}
          settings={settings}
          contracts={contracts}
          initialData={editingContract || undefined}
          initialMode={modalMode}
          prefilledBooking={prefilledBooking || undefined}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
}
