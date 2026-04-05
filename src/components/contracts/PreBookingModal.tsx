import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { format, addHours, addDays, differenceInDays } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { BaseType, Contract, ContractStatus } from '../../types';
import { CC_OBJECTS, GB_OBJECTS, GB_SERVICES } from '../../constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface PreBookingModalProps {
  isOpen: boolean;
  isDarkMode: boolean;
  onClose: () => void;
  onSave: (contract: Contract) => void;
  onOpenContract: () => void;
  prefilledBooking: { objectId: string; date: Date; baseType: BaseType } | null;
}

export default function PreBookingModal({
  isOpen,
  isDarkMode,
  onClose,
  onSave,
  onOpenContract,
  prefilledBooking
}: PreBookingModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+7 ');
  const [email, setEmail] = useState('');
  const [guestsCount, setGuestsCount] = useState('1');
  const [comment, setComment] = useState('');
  const [showComment, setShowComment] = useState(false);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    let digits = value.replace(/\D/g, '');
    
    if (!digits) {
      setPhone('+7 ');
      return;
    }

    // Always strip the first '7' or '8' (the country code we provide)
    if (digits.startsWith('7') || digits.startsWith('8')) {
      digits = digits.substring(1);
    }
    
    // Handle mistakes:
    // 1. Pasted full number (11+ digits starting with 7 or 8)
    if (digits.length >= 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
      digits = digits.substring(1);
    } 
    // 2. Typed 7 or 8 as the first digit
    else if (digits.length === 1 && (digits === '7' || digits === '8')) {
      digits = '';
    }
    // 3. Typed 89 or 79 (clearly meant 9...)
    else if (digits.startsWith('89') || digits.startsWith('79')) {
      digits = digits.substring(1);
    }
    
    // Limit to 10 digits (Russian phone number without country code)
    digits = digits.substring(0, 10);
    
    let formatted = '+7';
    if (digits.length > 0) {
      formatted += ` (${digits.substring(0, 3)}`;
    }
    if (digits.length >= 4) {
      formatted += `) ${digits.substring(3, 6)}`;
    }
    if (digits.length >= 7) {
      formatted += `-${digits.substring(6, 8)}`;
    }
    if (digits.length >= 9) {
      formatted += `-${digits.substring(8, 10)}`;
    }
    
    setPhone(formatted);
  };

  const handleStartTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStartTime = e.target.value;
    setStartTime(newStartTime);
    setError(null);
    
    if (newStartTime && startDate) {
      const start = new Date(`${startDate}T${newStartTime}`);
      const end = new Date(`${endDate}T${endTime}`);
      const minHours = isCC ? 3 : 1;
      const minEnd = addHours(start, minHours);
      
      if (end < minEnd) {
        setEndDate(format(minEnd, 'yyyy-MM-dd'));
        setEndTime(format(minEnd, 'HH:mm'));
      }
    }
  };

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStartDate = e.target.value;
    setStartDate(newStartDate);
    setError(null);
    
    if (newStartDate && endDate) {
      const start = new Date(newStartDate);
      const end = new Date(endDate);
      
      if (isGBCottage) {
        const minEnd = addDays(start, 1);
        if (end < minEnd) {
          setEndDate(format(minEnd, 'yyyy-MM-dd'));
        }
      } else {
        const startDateTime = new Date(`${newStartDate}T${startTime}`);
        const endDateTime = new Date(`${endDate}T${endTime}`);
        const minHours = isCC ? 3 : 1;
        const minEnd = addHours(startDateTime, minHours);
        
        if (endDateTime < minEnd) {
          setEndDate(format(minEnd, 'yyyy-MM-dd'));
          setEndTime(format(minEnd, 'HH:mm'));
        }
      }
    }
  };

  useEffect(() => {
    if (isOpen && prefilledBooking) {
      setName('');
      setPhone('+7 ');
      setEmail('');
      setGuestsCount('1');
      setComment('');
      setShowComment(false);
      setError(null);

      const isGBCottage = GB_OBJECTS.some(obj => obj.id === prefilledBooking.objectId);
      const isCC = prefilledBooking.baseType === 'chunga-changa';
      
      if (isGBCottage) {
        setStartDate(format(prefilledBooking.date, 'yyyy-MM-dd'));
        setEndDate(format(addDays(prefilledBooking.date, 1), 'yyyy-MM-dd'));
      } else {
        const start = prefilledBooking.date;
        let end = new Date(start);
        if (isCC) {
          end = addHours(start, 3);
        } else {
          end = addHours(start, 1);
        }
        setStartDate(format(start, 'yyyy-MM-dd'));
        setEndDate(format(end, 'yyyy-MM-dd'));
        setStartTime(format(start, 'HH:mm'));
        setEndTime(format(end, 'HH:mm'));
      }
    }
  }, [isOpen, prefilledBooking]);

  if (!isOpen || !prefilledBooking) return null;

  const isGBCottage = GB_OBJECTS.some(obj => obj.id === prefilledBooking.objectId);
  const isCC = prefilledBooking.baseType === 'chunga-changa';

  const handleSave = () => {
    const phoneDigits = phone.replace(/\D/g, '');
    if (!name || phoneDigits.length < 11) {
      setError('Пожалуйста, заполните обязательные поля (Имя и корректный Телефон)');
      return;
    }

    let startDateTime = '';
    let endDateTime = '';

    if (isGBCottage) {
      startDateTime = `${startDate}T14:00:00`; // Default check-in time
      endDateTime = `${endDate}T12:00:00`; // Default check-out time
      
      const start = new Date(startDateTime);
      const end = new Date(endDateTime);
      const diffDays = differenceInDays(end, start);
      
      if (diffDays < 1) {
        setError('Минимальное время бронирования коттеджа - 1 сутки');
        return;
      }
    } else {
      startDateTime = `${startDate}T${startTime}:00`;
      endDateTime = `${endDate}T${endTime}:00`;
      
      const start = new Date(startDateTime);
      const end = new Date(endDateTime);
      const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      const minHours = isCC ? 3 : 1;
      
      if (diffHours < minHours) {
        setError(`Минимальное время бронирования - ${minHours} ${minHours === 1 ? 'час' : 'часа'}`);
        return;
      }
    }

    const newContract: Contract = {
      id: Math.random().toString(36).substr(2, 9),
      number: `ПБ-${format(new Date(), 'yyMMdd-HHmm')}`,
      clientId: '', // No client assigned yet, or we could create a temporary one
      baseType: prefilledBooking.baseType,
      status: 'pre_booking',
      totalAmount: 0,
      prepayment: 0,
      remainder: 0,
      createdAt: new Date().toISOString(),
      dateSigned: format(new Date(), 'yyyy-MM-dd'),
      nextReminderAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      guestsCount: parseInt(guestsCount) || 1,
      comment: comment,
      bookings: [
        {
          id: Math.random().toString(36).substr(2, 9),
          contractId: '', // Will be set when saving
          objectId: prefilledBooking.objectId,
          baseType: prefilledBooking.baseType,
          type: isGBCottage ? 'main' : (isCC ? 'main' : 'service'),
          startTime: startDateTime,
          endTime: endDateTime,
          price: 0
        }
      ]
    };

    // We need to pass the temporary client info somehow, but for now we can store it in comment or create a mock client
    // Since we don't have a way to create a client here directly without modifying App.tsx state,
    // we'll just add it to the comment for now, or we can add temporary fields to Contract.
    // Let's add it to the comment if it's a pre-booking without a real client.
    newContract.comment = `Имя: ${name}\nТелефон: ${phone}\nEmail: ${email}\n\n${comment}`;

    onSave(newContract);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className={cn(
        "w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col",
        isDarkMode ? "bg-[#1a1a1a] text-white" : "bg-white text-gray-900"
      )}>
        <div className="flex items-center justify-between p-6 pb-4">
          <h2 className="text-xl font-bold">Создание предброни</h2>
          <button 
            onClick={onClose}
            className={cn(
              "p-2 rounded-lg transition-colors",
              isDarkMode ? "hover:bg-white/10 text-gray-400" : "hover:bg-gray-100 text-gray-600"
            )}
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 pt-0 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1.5">Имя <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              placeholder="Фамилия И.О."
              value={name}
              onChange={e => setName(e.target.value)}
              className={cn(
                "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
              )}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Телефон <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              value={phone}
              onChange={handlePhoneChange}
              placeholder="+7 (999) 000-00-00"
              maxLength={18}
              className={cn(
                "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase text-gray-500">
                {isGBCottage ? 'Дата заезда' : 'Заезд'}
              </label>
              {isGBCottage ? (
                <input 
                  type="date" 
                  value={startDate}
                  onChange={handleStartDateChange}
                  className={cn(
                    "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                    isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                  )}
                />
              ) : (
                <input 
                  type="time" 
                  value={startTime}
                  onChange={handleStartTimeChange}
                  className={cn(
                    "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                    isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                  )}
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase text-gray-500">
                {isGBCottage ? 'Дата выезда' : 'Выезд'}
              </label>
              {isGBCottage ? (
                <input 
                  type="date" 
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className={cn(
                    "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                    isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                  )}
                />
              ) : (
                <input 
                  type="time" 
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className={cn(
                    "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                    isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                  )}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Кол-во человек</label>
              <input 
                type="number" 
                min="1"
                value={guestsCount}
                onChange={e => setGuestsCount(e.target.value)}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                  isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                )}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Email</label>
              <input 
                type="email" 
                placeholder="email@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl border outline-none transition-all",
                  isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                )}
              />
            </div>
          </div>

          {!showComment ? (
            <button 
              onClick={() => setShowComment(true)}
              className="flex items-center gap-2 text-xs font-bold text-gray-400 hover:text-gray-300 uppercase tracking-wider mt-2"
            >
              <Plus size={14} className="text-[#eab308]" />
              Добавить комментарий
            </button>
          ) : (
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase text-gray-500">Комментарий</label>
              <textarea 
                value={comment}
                onChange={e => setComment(e.target.value)}
                rows={3}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl border outline-none transition-all resize-none",
                  isDarkMode ? "bg-[#0f0f0f] border-white/10 focus:border-[#eab308]" : "bg-gray-50 border-gray-200 focus:border-[#eab308]"
                )}
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button 
              onClick={handleSave}
              className="flex-1 bg-[#ffc107] hover:bg-[#ffca28] text-black font-bold py-3 rounded-xl transition-colors"
            >
              Сохранить
            </button>
            <button 
              onClick={onOpenContract}
              className={cn(
                "flex-1 font-bold py-3 rounded-xl transition-colors",
                isDarkMode ? "bg-[#0f0f0f] hover:bg-[#1a1a1a] text-white border border-white/10" : "bg-gray-100 hover:bg-gray-200 text-gray-900"
              )}
            >
              Договор
            </button>
          </div>
          
          <button 
            onClick={onClose}
            className="w-full text-center py-2 text-sm text-gray-400 hover:text-gray-300 transition-colors"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
}
