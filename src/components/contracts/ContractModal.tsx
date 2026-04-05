import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Search, Calendar, Clock, Download, Mail, Check, ChevronDown, Plus, Trash2, Edit2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { format, differenceInDays, addHours, startOfHour, addDays, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Contract, Client, Settings, BaseType, ContractStatus, Booking } from '../../types';
import { CC_OBJECTS, GB_OBJECTS, GB_SERVICES } from '../../constants';
import { generateContractHTML } from '../../lib/utils';
import html2pdf from 'html2pdf.js';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ContractModalProps {
  isOpen: boolean;
  isDarkMode: boolean;
  onClose: () => void;
  onSave: (contract: Contract) => void;
  initialData?: Contract | null;
  clients: Client[];
  settings: Settings;
  contracts: Contract[];
  prefilledBooking?: { objectId: string; date: Date; baseType: BaseType };
  initialMode?: 'view' | 'edit';
}

interface FormValues {
  number: string;
  dateSigned: string;
  totalAmount: number;
  prepayment: number;
  guestsCount: number;
  comment: string;
  
  ccCottageId: string;
  ccIsDaily: boolean;
  ccCheckInDate: string;
  ccCheckInTime: string;
  ccCheckOutDate: string;
  ccCheckOutTime: string;
  
  gbHasCottage: boolean;
  gbCottageId: string;
  gbCheckInDate: string;
  gbCheckInTime: string;
  gbCheckOutDate: string;
  gbCheckOutTime: string;
  gbDaysCount: number;
  
  gbHasBath: boolean;
  gbBathDate: string;
  gbBathTimeFrom: string;
  gbBathTimeTo: string;
  gbBathCost: number;
  gbBathGuests: number;
  
  gbHasFurako: boolean;
  gbFurakoDate: string;
  gbFurakoTimeFrom: string;
  gbFurakoTimeTo: string;
  gbFurakoCost: number;
  gbFurakoGuests: number;
}

const getContractCategory = (contract: Contract) => {
  if (contract.baseType === 'chunga-changa') return 'cc';
  const hasCottage = contract.bookings.some(b => b.type === 'main');
  if (hasCottage) return 'gb';
  const hasBath = contract.bookings.some(b => b.objectId === 'bath');
  if (hasBath) return 'bath';
  const hasFurako = contract.bookings.some(b => b.objectId === 'furako');
  if (hasFurako) return 'furako';
  return 'gb';
};

export default function ContractModal({ 
  isOpen, 
  isDarkMode, 
  onClose, 
  onSave, 
  initialData, 
  clients, 
  settings,
  contracts,
  prefilledBooking,
  initialMode = 'edit'
}: ContractModalProps) {
  const [baseType, setBaseType] = useState<BaseType>(initialData?.baseType || prefilledBooking?.baseType || 'chunga-changa');
  const [status, setStatus] = useState<ContractStatus>(initialData?.status || 'signed_not_paid');
  const [mode, setMode] = useState<'view' | 'edit'>(initialMode);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(initialData?.clientId || null);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showComment, setShowComment] = useState(!!initialData?.comment);

  const [showCcCottageDropdown, setShowCcCottageDropdown] = useState(false);
  const [showGbCottageDropdown, setShowGbCottageDropdown] = useState(false);
  const clientDropdownRef = useRef<HTMLDivElement>(null);
  const ccDropdownRef = useRef<HTMLDivElement>(null);
  const gbDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (clientDropdownRef.current && !clientDropdownRef.current.contains(event.target as Node)) {
        setShowClientDropdown(false);
      }
      if (ccDropdownRef.current && !ccDropdownRef.current.contains(event.target as Node)) {
        setShowCcCottageDropdown(false);
      }
      if (gbDropdownRef.current && !gbDropdownRef.current.contains(event.target as Node)) {
        setShowGbCottageDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initialCategory = useMemo(() => {
    if (initialData) return getContractCategory(initialData);
    if (prefilledBooking?.baseType === 'chunga-changa') return 'cc';
    if (prefilledBooking?.baseType === 'golubaya-bukhta') return 'gb';
    return 'cc';
  }, [initialData, prefilledBooking]);

  const initialNextContractNumber = useMemo(() => {
    const relevantContracts = contracts.filter(c => getContractCategory(c) === initialCategory);
    if (relevantContracts.length === 0) return '1';
    const numbers = relevantContracts.map(c => parseInt(c.number, 10)).filter(n => !isNaN(n));
    if (numbers.length === 0) return '1';
    return (Math.max(...numbers) + 1).toString();
  }, [contracts, initialCategory]);

  const safeFormat = (dateStr: string | undefined, formatStr: string, fallback: string) => {
    if (!dateStr) return fallback;
    try {
      const date = parseISO(dateStr);
      if (isNaN(date.getTime())) return fallback;
      return format(date, formatStr);
    } catch {
      return fallback;
    }
  };

  const { register, handleSubmit, watch, setValue, getValues, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      number: initialData?.number || initialNextContractNumber,
      dateSigned: initialData?.dateSigned || format(new Date(), 'yyyy-MM-dd'),
      totalAmount: initialData?.totalAmount || 0,
      prepayment: initialData?.prepayment || 0,
      guestsCount: initialData?.guestsCount || 0,
      comment: initialData?.comment || '',
      
      // CC
      ccCottageId: initialData?.baseType === 'chunga-changa' && initialData.bookings.length > 0 ? initialData.bookings[0].objectId : (prefilledBooking?.baseType === 'chunga-changa' ? prefilledBooking.objectId : ''),
      ccIsDaily: false,
      ccCheckInDate: initialData?.baseType === 'chunga-changa' && initialData.bookings.length > 0 ? safeFormat(initialData.bookings[0].startTime, "yyyy-MM-dd", format(new Date(), "yyyy-MM-dd")) : (prefilledBooking?.baseType === 'chunga-changa' ? format(prefilledBooking.date, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd")),
      ccCheckInTime: initialData?.baseType === 'chunga-changa' && initialData.bookings.length > 0 ? safeFormat(initialData.bookings[0].startTime, "HH:mm", "14:00") : (prefilledBooking?.baseType === 'chunga-changa' ? format(prefilledBooking.date, "HH:mm") : "14:00"),
      ccCheckOutDate: initialData?.baseType === 'chunga-changa' && initialData.bookings.length > 0 ? safeFormat(initialData.bookings[0].endTime, "yyyy-MM-dd", format(new Date(), "yyyy-MM-dd")) : (prefilledBooking?.baseType === 'chunga-changa' ? format(addHours(prefilledBooking.date, 3), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd")),
      ccCheckOutTime: initialData?.baseType === 'chunga-changa' && initialData.bookings.length > 0 ? safeFormat(initialData.bookings[0].endTime, "HH:mm", "17:00") : (prefilledBooking?.baseType === 'chunga-changa' ? format(addHours(prefilledBooking.date, 3), "HH:mm") : "17:00"),
      
      // GB
      gbHasCottage: initialData?.baseType === 'golubaya-bukhta' ? initialData.bookings.some(b => b.type === 'main') : true,
      gbCottageId: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.type === 'main') ? initialData.bookings.find(b => b.type === 'main')!.objectId : (prefilledBooking?.baseType === 'golubaya-bukhta' ? prefilledBooking.objectId : ''),
      gbCheckInDate: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.type === 'main') ? safeFormat(initialData.bookings.find(b => b.type === 'main')!.startTime, "yyyy-MM-dd", format(new Date(), "yyyy-MM-dd")) : (prefilledBooking?.baseType === 'golubaya-bukhta' ? format(prefilledBooking.date, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd")),
      gbCheckInTime: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.type === 'main') ? safeFormat(initialData.bookings.find(b => b.type === 'main')!.startTime, "HH:mm", "17:00") : "17:00",
      gbCheckOutDate: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.type === 'main') ? safeFormat(initialData.bookings.find(b => b.type === 'main')!.endTime, "yyyy-MM-dd", format(addDays(new Date(), 1), "yyyy-MM-dd")) : (prefilledBooking?.baseType === 'golubaya-bukhta' ? format(addDays(prefilledBooking.date, 1), "yyyy-MM-dd") : format(addDays(new Date(), 1), "yyyy-MM-dd")),
      gbCheckOutTime: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.type === 'main') ? safeFormat(initialData.bookings.find(b => b.type === 'main')!.endTime, "HH:mm", "14:00") : "14:00",
      gbDaysCount: (() => {
        if (initialData?.baseType === 'golubaya-bukhta') {
          const mainBooking = initialData.bookings.find(b => b.type === 'main');
          if (mainBooking) {
            const start = parseISO(mainBooking.startTime);
            const end = parseISO(mainBooking.endTime);
            if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
              return differenceInDays(end, start);
            }
          }
        }
        return 1;
      })(),
      
      gbHasBath: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.some(b => b.objectId === 'bath'),
      gbBathDate: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'bath') ? safeFormat(initialData.bookings.find(b => b.objectId === 'bath')!.startTime, "yyyy-MM-dd", format(new Date(), "yyyy-MM-dd")) : format(new Date(), "yyyy-MM-dd"),
      gbBathTimeFrom: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'bath') ? safeFormat(initialData.bookings.find(b => b.objectId === 'bath')!.startTime, "HH:mm", '18:00') : '18:00',
      gbBathTimeTo: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'bath') ? safeFormat(initialData.bookings.find(b => b.objectId === 'bath')!.endTime, "HH:mm", '20:00') : '20:00',
      gbBathCost: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'bath') ? initialData.bookings.find(b => b.objectId === 'bath')!.price || 0 : 0,
      gbBathGuests: 0,
      
      gbHasFurako: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.some(b => b.objectId === 'furako'),
      gbFurakoDate: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'furako') ? safeFormat(initialData.bookings.find(b => b.objectId === 'furako')!.startTime, "yyyy-MM-dd", format(new Date(), "yyyy-MM-dd")) : format(new Date(), "yyyy-MM-dd"),
      gbFurakoTimeFrom: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'furako') ? safeFormat(initialData.bookings.find(b => b.objectId === 'furako')!.startTime, "HH:mm", '18:00') : '18:00',
      gbFurakoTimeTo: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'furako') ? safeFormat(initialData.bookings.find(b => b.objectId === 'furako')!.endTime, "HH:mm", '20:00') : '20:00',
      gbFurakoCost: initialData?.baseType === 'golubaya-bukhta' && initialData.bookings.find(b => b.objectId === 'furako') ? initialData.bookings.find(b => b.objectId === 'furako')!.price || 0 : 0,
      gbFurakoGuests: 0,
    }
  });

  const totalAmount = watch('totalAmount') || 0;
  const prepayment = watch('prepayment') || 0;
  const remainder = totalAmount - prepayment;

  const ccCottageId = watch('ccCottageId');
  const ccIsDaily = watch('ccIsDaily');
  const ccCheckInDate = watch('ccCheckInDate');
  const ccCheckInTime = watch('ccCheckInTime');

  const gbHasCottage = watch('gbHasCottage');
  const gbCottageId = watch('gbCottageId');
  const gbCheckInDate = watch('gbCheckInDate');
  const gbCheckOutDate = watch('gbCheckOutDate');
  const gbDaysCount = watch('gbDaysCount');
  const gbHasBath = watch('gbHasBath');
  const gbHasFurako = watch('gbHasFurako');

  const currentCategory = useMemo(() => {
    if (baseType === 'chunga-changa') return 'cc';
    if (gbHasCottage) return 'gb';
    if (gbHasBath) return 'bath';
    if (gbHasFurako) return 'furako';
    return 'gb';
  }, [baseType, gbHasCottage, gbHasBath, gbHasFurako]);

  const prevCcValues = useRef({
    ccCheckInDate: '',
    ccCheckInTime: '',
    ccIsDaily: false
  });

  const prevGbValues = useRef({
    gbCheckInDate: '',
    gbCheckOutDate: '',
    gbDaysCount: 0 as number | undefined
  });

  useEffect(() => {
    if (!initialData) {
      const relevantContracts = contracts.filter(c => getContractCategory(c) === currentCategory);
      let nextNum = '1';
      if (relevantContracts.length > 0) {
        const numbers = relevantContracts.map(c => parseInt(c.number, 10)).filter(n => !isNaN(n));
        if (numbers.length > 0) {
          nextNum = (Math.max(...numbers) + 1).toString();
        }
      }
      if (getValues('number') !== nextNum) {
        setValue('number', nextNum);
      }
    }
  }, [currentCategory, contracts, initialData, setValue, getValues]);

  useEffect(() => {
    if (baseType === 'chunga-changa' && ccCottageId !== 'cc-6' && ccCottageId !== 'cc-9') {
      if (getValues('ccIsDaily')) {
        setValue('ccIsDaily', false);
      }
    }
  }, [ccCottageId, baseType, setValue, getValues]);

  useEffect(() => {
    if (baseType !== 'chunga-changa') return;

    const isCheckInDateChanged = ccCheckInDate !== prevCcValues.current.ccCheckInDate;
    const isCheckInTimeChanged = ccCheckInTime !== prevCcValues.current.ccCheckInTime;
    const isDailyChanged = ccIsDaily !== prevCcValues.current.ccIsDaily;

    if (!isCheckInDateChanged && !isCheckInTimeChanged && !isDailyChanged) return;

    if (ccCheckInDate) {
      if (ccIsDaily) {
        if (getValues('ccCheckInTime') !== '13:00') {
          setValue('ccCheckInTime', '13:00');
        }
        const checkInDateObj = parseISO(`${ccCheckInDate}T13:00`);
        if (!isNaN(checkInDateObj.getTime())) {
          const checkOutDateObj = addDays(checkInDateObj, 1);
          const formattedOutDate = format(checkOutDateObj, "yyyy-MM-dd");
          if (getValues('ccCheckOutDate') !== formattedOutDate) {
            setValue('ccCheckOutDate', formattedOutDate);
          }
          if (getValues('ccCheckOutTime') !== '12:00') {
            setValue('ccCheckOutTime', '12:00');
          }
        }
      } else if (ccCheckInTime) {
        const checkInDateObj = parseISO(`${ccCheckInDate}T${ccCheckInTime}`);
        if (!isNaN(checkInDateObj.getTime())) {
          const checkOutDateObj = addHours(checkInDateObj, 3);
          const formattedOutDate = format(checkOutDateObj, "yyyy-MM-dd");
          const formattedOutTime = format(checkOutDateObj, "HH:mm");
          if (getValues('ccCheckOutDate') !== formattedOutDate) {
            setValue('ccCheckOutDate', formattedOutDate);
          }
          if (getValues('ccCheckOutTime') !== formattedOutTime) {
            setValue('ccCheckOutTime', formattedOutTime);
          }
        }
      }
    }

    prevCcValues.current = { ccCheckInDate, ccCheckInTime, ccIsDaily };
  }, [ccCheckInDate, ccCheckInTime, ccIsDaily, baseType, setValue, getValues]);

  useEffect(() => {
    if (baseType !== 'golubaya-bukhta') return;

    const isCheckInChanged = gbCheckInDate !== prevGbValues.current.gbCheckInDate;
    const isCheckOutChanged = gbCheckOutDate !== prevGbValues.current.gbCheckOutDate;
    const isDaysChanged = gbDaysCount !== prevGbValues.current.gbDaysCount;

    if (!isCheckInChanged && !isCheckOutChanged && !isDaysChanged) return;

    if (isCheckInChanged || isDaysChanged) {
      if (gbCheckInDate && gbDaysCount !== undefined && !isNaN(Number(gbDaysCount))) {
        const checkInDate = parseISO(gbCheckInDate);
        if (!isNaN(checkInDate.getTime())) {
          const checkOutDate = addDays(checkInDate, Number(gbDaysCount));
          const formattedOut = format(checkOutDate, "yyyy-MM-dd");
          if (getValues('gbCheckOutDate') !== formattedOut) {
            setValue('gbCheckOutDate', formattedOut);
          }
        }
      }
    } else if (isCheckOutChanged) {
      if (gbCheckInDate && gbCheckOutDate) {
        const checkInDate = parseISO(gbCheckInDate);
        const checkOutDate = parseISO(gbCheckOutDate);
        if (!isNaN(checkInDate.getTime()) && !isNaN(checkOutDate.getTime())) {
          const days = differenceInDays(checkOutDate, checkInDate);
          if (days >= 0 && getValues('gbDaysCount') !== days) {
            setValue('gbDaysCount', days);
          }
        }
      }
    }

    prevGbValues.current = { gbCheckInDate, gbCheckOutDate, gbDaysCount };
  }, [gbCheckInDate, gbCheckOutDate, gbDaysCount, baseType, setValue, getValues]);

  useEffect(() => {
    if (status === 'cancelled') return;
    if (prepayment === 0) {
      setStatus('signed_not_paid');
    } else if (prepayment >= totalAmount) {
      setStatus('paid');
    } else {
      setStatus('partial_paid');
    }
  }, [totalAmount, prepayment, status]);

  const filteredClients = useMemo(() => {
    if (!clientSearch) return [];
    const searchLower = clientSearch.toLowerCase();
    const searchDigits = clientSearch.replace(/\D/g, '');

    return clients.filter(c => {
      const fullName = (c.type === 'physical' ? `${c.lastName} ${c.firstName} ${c.middleName || ''}` : c.organizationName).toLowerCase();
      const phoneDigits = c.phone.replace(/\D/g, '');
      
      const searchParts = searchLower.split(/\s+/).filter(Boolean);
      const matchesName = searchParts.length > 0 && searchParts.every(part => fullName.includes(part));
      const matchesPhone = searchDigits && phoneDigits.includes(searchDigits);
      
      return matchesName || matchesPhone;
    });
  }, [clientSearch, clients]);

  const selectedClient = clients.find(c => c.id === selectedClientId);

  const handleDownloadPDF = async () => {
    if (!selectedClient) return alert('Выберите арендатора');
    
    setIsGenerating(true);
    try {
      const data = getValues();
      const contract = createContractObject(data);
      const html = generateContractHTML(contract, selectedClient, settings);
      const element = document.createElement('div');
      element.innerHTML = html;
      
      const opt = {
        margin: 10,
        filename: `Договор_${contract.number}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Ошибка при генерации PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  const createContractObject = (data: FormValues): Contract => {
    const bookings: Booking[] = [];
    const contractId = initialData?.id || Math.random().toString(36).substr(2, 9);

    if (baseType === 'chunga-changa') {
      if (data.ccCheckInDate && data.ccCheckInTime && data.ccCheckOutDate && data.ccCheckOutTime) {
        const start = new Date(`${data.ccCheckInDate}T${data.ccCheckInTime}`);
        const end = new Date(`${data.ccCheckOutDate}T${data.ccCheckOutTime}`);
        
        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          bookings.push({
            id: Math.random().toString(36).substr(2, 9),
            contractId,
            objectId: data.ccCottageId,
            baseType: 'chunga-changa',
            type: 'main',
            startTime: start.toISOString(),
            endTime: end.toISOString(),
            price: data.totalAmount
          });
        }
      }
    } else {
      if (data.gbHasCottage && data.gbCheckInDate && data.gbCheckInTime && data.gbCheckOutDate && data.gbCheckOutTime) {
        const checkInDate = new Date(`${data.gbCheckInDate}T${data.gbCheckInTime}`);
        const checkOutDate = new Date(`${data.gbCheckOutDate}T${data.gbCheckOutTime}`);

        if (!isNaN(checkInDate.getTime()) && !isNaN(checkOutDate.getTime())) {
          bookings.push({
            id: Math.random().toString(36).substr(2, 9),
            contractId,
            objectId: data.gbCottageId,
            baseType: 'golubaya-bukhta',
            type: 'main',
            startTime: checkInDate.toISOString(),
            endTime: checkOutDate.toISOString(),
            price: data.totalAmount - (data.gbHasBath ? data.gbBathCost : 0) - (data.gbHasFurako ? data.gbFurakoCost : 0)
          });
        }
      }

      if (data.gbHasBath && data.gbBathDate && data.gbBathTimeFrom && data.gbBathTimeTo) {
        const bathStart = new Date(`${data.gbBathDate}T${data.gbBathTimeFrom}`);
        const bathEnd = new Date(`${data.gbBathDate}T${data.gbBathTimeTo}`);
        if (!isNaN(bathStart.getTime()) && !isNaN(bathEnd.getTime())) {
          bookings.push({
            id: Math.random().toString(36).substr(2, 9),
            contractId,
            objectId: 'bath',
            baseType: 'golubaya-bukhta',
            type: 'service',
            startTime: bathStart.toISOString(),
            endTime: bathEnd.toISOString(),
            price: data.gbBathCost
          });
        }
      }

      if (data.gbHasFurako && data.gbFurakoDate && data.gbFurakoTimeFrom && data.gbFurakoTimeTo) {
        const furakoStart = new Date(`${data.gbFurakoDate}T${data.gbFurakoTimeFrom}`);
        const furakoEnd = new Date(`${data.gbFurakoDate}T${data.gbFurakoTimeTo}`);
        if (!isNaN(furakoStart.getTime()) && !isNaN(furakoEnd.getTime())) {
          bookings.push({
            id: Math.random().toString(36).substr(2, 9),
            contractId,
            objectId: 'furako',
            baseType: 'golubaya-bukhta',
            type: 'service',
            startTime: furakoStart.toISOString(),
            endTime: furakoEnd.toISOString(),
            price: data.gbFurakoCost
          });
        }
      }
    }

    return {
      id: contractId,
      number: data.number,
      dateSigned: data.dateSigned,
      clientId: selectedClientId!,
      baseType,
      status,
      totalAmount: data.totalAmount,
      prepayment: data.prepayment,
      remainder,
      guestsCount: data.guestsCount,
      comment: data.comment,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      bookings
    };
  };

  const onSubmit = (data: FormValues) => {
    if (!selectedClientId) return alert('Выберите арендатора');
    if (baseType === 'chunga-changa' && (!data.ccCottageId || !data.ccCheckInDate || !data.ccCheckOutDate)) {
      return alert('Заполните данные бронирования');
    }
    if (baseType === 'golubaya-bukhta' && data.gbHasCottage && (!data.gbCottageId || !data.gbCheckInDate || !data.gbCheckOutDate)) {
      return alert('Заполните данные бронирования коттеджа');
    }
    if (baseType === 'golubaya-bukhta' && !data.gbHasCottage && !data.gbHasBath && !data.gbHasFurako) {
      return alert('Выберите хотя бы одну услугу для бронирования');
    }

    const contract = createContractObject(data);
    onSave(contract);
  };

  const handleAnnul = () => {
    setStatus('cancelled');
    const data = getValues();
    const contract = createContractObject(data);
    contract.status = 'cancelled';
    onSave(contract);
  };

  const CustomCheckbox = ({ checked, onChange, label, colorClass, disabled }: { checked: boolean, onChange: (e: any) => void, label: string, colorClass: string, disabled?: boolean }) => (
    <label className={cn("flex items-center gap-3 group", disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer")}>
      <div className={cn(
        "w-5 h-5 rounded flex items-center justify-center transition-all border",
        checked 
          ? cn(colorClass, "border-transparent") 
          : (isDarkMode ? "bg-white/5 border-white/10 group-hover:border-white/20" : "bg-white border-gray-300 group-hover:border-gray-400")
      )}>
        {checked && <Check size={14} className="text-white" />}
      </div>
      <input type="checkbox" className="hidden" checked={checked} onChange={onChange} disabled={disabled} />
      <span className={cn("text-sm font-bold uppercase tracking-wider", checked ? colorClass.replace('bg-', 'text-') : "text-gray-500")}>{label}</span>
    </label>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className={cn(
        "w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]",
        isDarkMode ? "bg-[#111111] border-white/10" : "bg-white border-gray-200"
      )}>
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-6">
            <h2 className="text-xl font-bold">{initialData ? `Договор №${initialData.number}` : 'Новый договор'}</h2>
            
            {/* Base Toggle */}
            {mode === 'edit' && !initialData ? (
              <div className="flex p-1 bg-black/20 rounded-xl">
                <button
                  type="button"
                  onClick={() => setBaseType('chunga-changa')}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                    baseType === 'chunga-changa' 
                      ? (isDarkMode ? "bg-white/10 text-white" : "bg-white text-black shadow-sm")
                      : "text-gray-500 hover:text-gray-300"
                  )}
                >
                  <div className="w-2 h-2 rounded-full bg-orange-500" />
                  Чунга-Чанга
                </button>
                <button
                  type="button"
                  onClick={() => setBaseType('golubaya-bukhta')}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                    baseType === 'golubaya-bukhta' 
                      ? (isDarkMode ? "bg-white/10 text-white" : "bg-white text-black shadow-sm")
                      : "text-gray-500 hover:text-gray-300"
                  )}
                >
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  Голубая Бухта
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-white/5 border border-white/5">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  baseType === 'chunga-changa' ? "bg-orange-500" : "bg-blue-500"
                )} />
                <span className="text-sm font-medium">
                  {baseType === 'chunga-changa' ? 'Чунга-Чанга' : 'Голубая Бухта'}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            {mode === 'view' && (
              <button 
                onClick={() => setMode('edit')}
                title="Редактировать"
                className={cn(
                  "flex items-center justify-center p-2 rounded-lg transition-all border",
                  isDarkMode ? "bg-white/5 border-white/10 hover:bg-white/10 text-orange-500" : "bg-white border-gray-200 hover:bg-gray-50 text-orange-500"
                )}
              >
                <Edit2 size={16} />
              </button>
            )}
            {mode === 'edit' && initialData && status !== 'cancelled' && (
              <button 
                type="button"
                onClick={handleAnnul}
                className={cn(
                  "px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all border",
                  isDarkMode ? "bg-red-500/10 border-red-500/20 text-red-500 hover:bg-red-500/20" : "bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
                )}
              >
                Аннулировать
              </button>
            )}
            <span className={cn(
              "px-2 py-1 rounded-md text-[10px] font-bold uppercase",
              status === 'paid' ? "bg-green-500/10 text-green-500" : 
              status === 'partial_paid' ? "bg-yellow-500/10 text-yellow-500" :
              status === 'cancelled' ? "bg-red-500/10 text-red-500" :
              "bg-orange-500/10 text-orange-500"
            )}>
              {status === 'paid' ? 'Оплачен' : 
               status === 'partial_paid' ? 'Частично оплачен' : 
               status === 'cancelled' ? 'Аннулирован' :
               'Не оплачен'}
            </span>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/5 text-gray-500">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          <form id="contract-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <fieldset disabled={mode === 'view'} className="space-y-6 border-none p-0 m-0">
            <div className="flex justify-end gap-6 mb-4">
              <div className="flex items-center gap-2">
                <div className="text-[10px] text-gray-500 uppercase font-bold">№</div>
                <input 
                  {...register('number', { required: true })}
                  disabled={mode === 'view'}
                  className={cn(
                    "w-16 px-2 py-1 rounded-lg text-sm font-bold outline-none border transition-all text-right",
                    isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500 text-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500 text-orange-500"
                  )}
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="text-[10px] text-gray-500 uppercase font-bold">Дата</div>
                <input 
                  type="date"
                  {...register('dateSigned', { required: true })}
                  disabled={mode === 'view'}
                  className={cn(
                    "px-2 py-1 rounded-lg text-sm font-bold outline-none border transition-all",
                    isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                  )}
                />
              </div>
            </div>
            {/* Main Info & Cottage Selection */}
            <div className="flex gap-6">
              <section className={cn("space-y-2 relative", baseType === 'chunga-changa' ? "flex-1" : "w-full")} ref={clientDropdownRef}>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Арендатор *</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input 
                    type="text"
                    placeholder="Поиск по ФИО или телефону..."
                    value={selectedClient ? (selectedClient.type === 'physical' ? `${selectedClient.lastName} ${selectedClient.firstName} ${selectedClient.middleName || ''}` : selectedClient.organizationName) : clientSearch}
                    disabled={mode === 'view'}
                    onChange={(e) => {
                      if (mode === 'view') return;
                      setClientSearch(e.target.value);
                      setSelectedClientId(null);
                      setShowClientDropdown(true);
                    }}
                    onFocus={() => mode === 'edit' && setShowClientDropdown(true)}
                    className={cn(
                      "w-full pl-9 pr-4 py-2 rounded-xl text-sm outline-none border transition-all",
                      isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500",
                      selectedClient?.isBlacklisted && "border-red-500/50"
                    )}
                  />
                  {showClientDropdown && filteredClients.length > 0 && (
                    <div className={cn(
                      "absolute top-full left-0 w-full mt-2 rounded-xl border shadow-xl z-[100] max-h-60 overflow-y-auto custom-scrollbar",
                      isDarkMode ? "bg-[#1a1a1a] border-white/10" : "bg-white border-gray-200"
                    )}>
                      {filteredClients.map(client => (
                        <div 
                          key={client.id}
                          onClick={() => {
                            setSelectedClientId(client.id);
                            setShowClientDropdown(false);
                            setClientSearch('');
                          }}
                          className={cn(
                            "px-4 py-3 cursor-pointer border-b last:border-0 transition-colors",
                            isDarkMode ? "hover:bg-white/5 border-white/5" : "hover:bg-gray-50 border-gray-100"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <div className="font-bold text-sm">
                              {client.type === 'physical' ? `${client.lastName} ${client.firstName} ${client.middleName || ''}` : client.organizationName}
                            </div>
                            {client.isBlacklisted && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-500 uppercase">ЧС</span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">{client.phone}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Cottage Selection (Right Side) - ONLY FOR CC */}
              {baseType === 'chunga-changa' && (
                <section className="flex-1">
                  <div className="space-y-2 relative" ref={ccDropdownRef}>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Коттедж *</label>
                      {(ccCottageId === 'cc-6' || ccCottageId === 'cc-9') && (
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            id="ccIsDaily"
                            {...register('ccIsDaily')}
                            className="w-3 h-3 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                          />
                          <label htmlFor="ccIsDaily" className="text-[10px] font-bold text-gray-500 uppercase cursor-pointer">На сутки</label>
                        </div>
                      )}
                    </div>
                    <div 
                      className={cn(
                        "w-full px-4 py-2 rounded-xl text-sm outline-none border transition-all flex items-center justify-between",
                        mode === 'edit' ? "cursor-pointer" : "cursor-default opacity-70 pointer-events-none",
                        isDarkMode ? "bg-white/5 border-white/10 hover:border-white/20" : "bg-gray-50 border-gray-200 hover:border-gray-300"
                      )}
                      onClick={() => mode === 'edit' && setShowCcCottageDropdown(!showCcCottageDropdown)}
                    >
                      <span>{ccCottageId ? CC_OBJECTS.find(o => o.id === ccCottageId)?.name : 'Выберите коттедж'}</span>
                      <ChevronDown size={16} className="text-gray-500" />
                    </div>
                    {showCcCottageDropdown && (
                      <div className={cn("absolute top-full left-0 w-full mt-2 rounded-xl border shadow-lg z-50", isDarkMode ? "bg-[#1a1a1a] border-white/10" : "bg-white border-gray-200")}>
                        {CC_OBJECTS.map(obj => (
                          <div 
                            key={obj.id} 
                            className={cn("px-4 py-2 cursor-pointer text-sm", isDarkMode ? "hover:bg-white/5" : "hover:bg-gray-50")}
                            onClick={() => {
                              setValue('ccCottageId', obj.id);
                              setShowCcCottageDropdown(false);
                            }}
                          >
                            {obj.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>

            {/* Booking Details (Check-in/out) - ONLY FOR CC */}
            {baseType === 'chunga-changa' && (
              <section className="space-y-2">
                <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Время заезда и выезда</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Заезд</label>
                    <div className="flex items-center gap-2">
                      <input type="date" {...register('ccCheckInDate')} disabled={mode === 'view'} className={cn("w-32 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                      <input type="time" {...register('ccCheckInTime')} disabled={mode === 'view'} className={cn("flex-1 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Выезд</label>
                    <div className="flex items-center gap-2">
                      <input type="date" {...register('ccCheckOutDate')} disabled={mode === 'view'} className={cn("w-32 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                      <input type="time" {...register('ccCheckOutTime')} disabled={mode === 'view'} className={cn("flex-1 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {baseType === 'golubaya-bukhta' && (
              <div className="space-y-6">
                {/* GB Main Cottage */}
                {(mode === 'edit' || gbHasCottage) && (
                  <div className={cn(
                    "p-6 rounded-2xl border relative group transition-all",
                    isDarkMode ? "bg-white/[0.02] border-white/5" : "bg-gray-50 border-gray-100",
                    !gbHasCottage && "opacity-50 grayscale"
                  )}>
                    <div className={cn("flex items-center gap-3", gbHasCottage && "mb-6")}>
                      <CustomCheckbox 
                        checked={gbHasCottage} 
                        onChange={(e) => setValue('gbHasCottage', e.target.checked)} 
                        label="Коттедж (Основной блок)" 
                        colorClass="bg-blue-500"
                        disabled={mode === 'view'}
                      />
                    </div>
                    {gbHasCottage && (
                      <div className="space-y-6 transition-all">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2 relative" ref={gbDropdownRef}>
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Коттедж *</label>
                            <div 
                              className={cn(
                                "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all flex items-center justify-between",
                                mode === 'edit' ? "cursor-pointer" : "cursor-default opacity-70 pointer-events-none",
                                isDarkMode ? "bg-white/5 border-white/10 hover:border-white/20" : "bg-gray-50 border-gray-200 hover:border-gray-300"
                              )}
                              onClick={() => mode === 'edit' && setShowGbCottageDropdown(!showGbCottageDropdown)}
                            >
                              <span>{gbCottageId ? GB_OBJECTS.find(o => o.id === gbCottageId)?.name : 'Выберите коттедж'}</span>
                              <ChevronDown size={16} className="text-gray-500" />
                            </div>
                            {showGbCottageDropdown && (
                              <div className={cn("absolute top-full left-0 w-full mt-2 rounded-xl border shadow-lg z-50", isDarkMode ? "bg-[#1a1a1a] border-white/10" : "bg-white border-gray-200")}>
                                {GB_OBJECTS.map(obj => (
                                  <div 
                                    key={obj.id} 
                                    className={cn("px-4 py-2 cursor-pointer text-sm", isDarkMode ? "hover:bg-white/5" : "hover:bg-gray-50")}
                                    onClick={() => {
                                      setValue('gbCottageId', obj.id);
                                      setShowGbCottageDropdown(false);
                                    }}
                                  >
                                    {obj.name}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Гостей</label>
                            <input 
                              type="number"
                              {...register('guestsCount', { valueAsNumber: true })}
                              disabled={mode === 'view'}
                              className={cn(
                                "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                                isDarkMode ? "bg-white/5 border-white/10 focus:border-blue-500" : "bg-gray-50 border-gray-200 focus:border-blue-500"
                              )}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-[1fr_1fr_80px] gap-6">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Заезд</label>
                            <div className="flex items-center gap-2">
                              <input type="date" {...register('gbCheckInDate')} disabled={mode === 'view'} className={cn("flex-1 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                              <input type="time" {...register('gbCheckInTime')} disabled={mode === 'view'} className={cn("w-32 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Выезд</label>
                            <div className="flex items-center gap-2">
                              <input type="date" {...register('gbCheckOutDate')} disabled={mode === 'view'} className={cn("flex-1 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                              <input type="time" {...register('gbCheckOutTime')} disabled={mode === 'view'} className={cn("w-32 px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Дней</label>
                            <input 
                              type="number"
                              {...register('gbDaysCount', { valueAsNumber: true })}
                              disabled={mode === 'view'}
                              className={cn(
                                "w-full px-4 py-2 rounded-xl text-sm outline-none border transition-all",
                                isDarkMode ? "bg-white/5 border-white/10 focus:border-blue-500" : "bg-gray-50 border-gray-200 focus:border-blue-500"
                              )}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Additional Services */}
                {(mode === 'edit' || gbHasBath || gbHasFurako) && (
                  <>
                    <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2 mt-6">Дополнительные услуги</h3>
                    <div className="grid grid-cols-2 gap-6">
                      {/* Russian Bath */}
                      {(mode === 'edit' || gbHasBath) && (
                        <div className={cn(
                          "p-6 rounded-2xl border transition-all",
                          isDarkMode ? "bg-white/[0.02] border-white/5" : "bg-gray-50 border-gray-100",
                          !gbHasBath && "opacity-50 grayscale"
                        )}>
                          <div className={cn(gbHasBath && "mb-6")}>
                            <CustomCheckbox 
                              checked={gbHasBath} 
                              onChange={(e) => setValue('gbHasBath', e.target.checked)} 
                              label="Русская баня" 
                              colorClass="bg-cyan-500"
                              disabled={mode === 'view'}
                            />
                          </div>
                          {gbHasBath && (
                            <div className="space-y-4 transition-all">
                              <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Дата услуги</label>
                                <input type="date" {...register('gbBathDate')} disabled={mode === 'view'} className={cn("w-full px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Время с</label>
                                  <input type="time" {...register('gbBathTimeFrom')} disabled={mode === 'view'} className={cn("w-full px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Время по</label>
                                  <input type="time" {...register('gbBathTimeTo')} disabled={mode === 'view'} className={cn("w-full px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Furako */}
                      {(mode === 'edit' || gbHasFurako) && (
                        <div className={cn(
                          "p-6 rounded-2xl border transition-all",
                          isDarkMode ? "bg-white/[0.02] border-white/5" : "bg-gray-50 border-gray-100",
                          !gbHasFurako && "opacity-50 grayscale"
                        )}>
                          <div className={cn(gbHasFurako && "mb-6")}>
                            <CustomCheckbox 
                              checked={gbHasFurako} 
                              onChange={(e) => setValue('gbHasFurako', e.target.checked)} 
                              label="Фурако" 
                              colorClass="bg-blue-400"
                              disabled={mode === 'view'}
                            />
                          </div>
                          {gbHasFurako && (
                            <div className="space-y-4 transition-all">
                              <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Дата услуги</label>
                                <input type="date" {...register('gbFurakoDate')} disabled={mode === 'view'} className={cn("w-full px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Время с</label>
                                  <input type="time" {...register('gbFurakoTimeFrom')} disabled={mode === 'view'} className={cn("w-full px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Время по</label>
                                  <input type="time" {...register('gbFurakoTimeTo')} disabled={mode === 'view'} className={cn("w-full px-4 py-2 rounded-xl text-sm outline-none border", isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")} />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Finance Section */}
            <section className="space-y-4">
              <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">Финансы</h3>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Стоимость аренды (₽) *</label>
                    <input 
                      type="number"
                      {...register('totalAmount', { required: true, valueAsNumber: true })}
                      disabled={mode === 'view'}
                      className={cn(
                        "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                        isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Внесена предоплата (₽)</label>
                    <input 
                      type="number"
                      {...register('prepayment', { valueAsNumber: true })}
                      disabled={mode === 'view'}
                      className={cn(
                        "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all",
                        isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className={cn(
                    "p-6 rounded-2xl border",
                    isDarkMode ? "bg-white/[0.02] border-white/5" : "bg-gray-50 border-gray-100"
                  )}>
                    <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Итоговая стоимость (₽)</div>
                    <div className="text-3xl font-bold mt-1">{totalAmount.toLocaleString()} ₽</div>
                  </div>
                  <div className={cn(
                    "p-6 rounded-2xl border",
                    isDarkMode ? "bg-orange-500/10 border-orange-500/20" : "bg-orange-50 border-orange-100"
                  )}>
                    <div className="text-[10px] font-bold text-orange-500 uppercase tracking-wider">Остаток к оплате</div>
                    <div className="text-3xl font-bold text-orange-500 mt-1">{remainder.toLocaleString()} ₽</div>
                  </div>
                </div>
              </div>
            </section>

            {(mode === 'edit' || watch('comment')) && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Комментарий</label>
                {mode === 'view' ? (
                  <div className={cn(
                    "w-full px-4 py-2.5 rounded-xl text-sm border",
                    isDarkMode ? "bg-white/5 border-white/10 text-gray-300" : "bg-gray-50 border-gray-200 text-gray-700"
                  )}>
                    {watch('comment')}
                  </div>
                ) : (
                  <textarea 
                    {...register('comment')}
                    rows={3}
                    className={cn(
                      "w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-all resize-none",
                      isDarkMode ? "bg-white/5 border-white/10 focus:border-orange-500" : "bg-gray-50 border-gray-200 focus:border-orange-500"
                    )}
                  />
                )}
              </div>
            )}
            </fieldset>
          </form>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative group">
              <button 
                type="button" 
                onClick={handleDownloadPDF}
                disabled={isGenerating}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border disabled:opacity-50",
                  isDarkMode ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-white border-gray-200 hover:bg-gray-50"
                )}
              >
                <Download size={18} />
                {isGenerating ? 'Генерация...' : 'Сформировать'}
                <ChevronDown size={16} />
              </button>
            </div>
            <button 
              type="button" 
              onClick={handleDownloadPDF}
              disabled={isGenerating}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border disabled:opacity-50",
                isDarkMode ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-white border-gray-200 hover:bg-gray-50"
              )}
            >
              <Download size={18} />
              Скачать документ
            </button>
            <button type="button" className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border",
              isDarkMode ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-white border-gray-200 hover:bg-gray-50"
            )}>
              <Mail size={18} />
              Email
            </button>
          </div>

          <div className="flex items-center gap-3">
            {mode === 'edit' && (
              <>
                <button 
                  type="submit"
                  form="contract-form"
                  className={cn(
                    "px-10 py-2.5 rounded-xl text-sm font-bold transition-all",
                    isDarkMode ? "bg-[#f59e0b] text-black hover:bg-[#d97706]" : "bg-orange-500 text-white hover:bg-orange-600"
                  )}
                >
                  ОК
                </button>
              </>
            )}
            <button 
              type="button"
              onClick={onClose}
              className={cn(
                "px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
                isDarkMode ? "hover:bg-white/5 text-gray-400" : "hover:bg-gray-100 text-gray-600"
              )}
            >
              {mode === 'view' ? 'Закрыть' : 'Отмена'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
