/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Save, Building2, FileText, Percent, Phone, MapPin } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Settings } from '../../types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SettingsViewProps {
  isDarkMode: boolean;
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
}

export default function SettingsView({ isDarkMode, settings, setSettings }: SettingsViewProps) {
  const { register, handleSubmit, formState: { isDirty } } = useForm({
    defaultValues: settings
  });

  const onSubmit = (data: Settings) => {
    setSettings(data);
    alert('Настройки сохранены');
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Настройки</h2>
        <button 
          onClick={handleSubmit(onSubmit)}
          disabled={!isDirty}
          className={cn(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50",
            isDarkMode ? "bg-[#f59e0b] text-black hover:bg-[#d97706]" : "bg-orange-500 text-white hover:bg-orange-600"
          )}
        >
          <Save size={18} />
          Сохранить изменения
        </button>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {/* Company Info */}
        <section className={cn(
          "p-8 rounded-3xl border space-y-6",
          isDarkMode ? "bg-[#111111] border-white/5" : "bg-white border-gray-200 shadow-sm"
        )}>
          <div className="flex items-center gap-3 border-b border-white/5 pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Building2 size={20} />
            </div>
            <h3 className="font-bold text-lg">Реквизиты организации</h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Наименование ООО</label>
              <input 
                {...register('companyName')}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                  isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                )}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">ИНН</label>
              <input 
                {...register('inn')}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                  isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                )}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Адрес</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 text-gray-500" size={16} />
                <textarea 
                  {...register('address')}
                  rows={2}
                  className={cn(
                    "w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none border transition-all resize-none",
                    isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                  )}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Телефон</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input 
                  {...register('phone')}
                  className={cn(
                    "w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                    isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                  )}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Taxes Settings */}
        <section className={cn(
          "p-8 rounded-3xl border space-y-6",
          isDarkMode ? "bg-[#111111] border-white/5" : "bg-white border-gray-200 shadow-sm"
        )}>
          <div className="flex items-center gap-3 border-b border-white/5 pb-4">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
              <Percent size={20} />
            </div>
            <h3 className="font-bold text-lg">Налоги и сборы</h3>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">НДС (%)</label>
            <div className="relative">
              <input 
                type="number"
                step="0.01"
                {...register('vatRate')}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                  isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                )}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">%</span>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">Используется при генерации документов (например, 0.05 = 5%)</p>
          </div>
        </section>
      </div>
    </div>
  );
}
