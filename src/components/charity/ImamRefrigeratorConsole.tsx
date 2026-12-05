'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ImamPortalPayload } from '@/types/charity';
import { formatJordanDateTime } from '@/lib/data/charity-data';
import { WafferLogo } from '@/components/ui/WafferLogo';
import {
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  LogOut,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Save,
  AlertCircle,
  Moon,
  ArrowRight,
} from 'lucide-react';

interface ImamRefrigeratorConsoleProps {
  authState: 'unauthenticated' | 'forbidden' | 'imam';
  initialPortal: ImamPortalPayload | null;
}

export const ImamRefrigeratorConsole: React.FC<ImamRefrigeratorConsoleProps> = ({
  authState: initialAuthState,
  initialPortal,
}) => {
  const [authState, setAuthState] = useState<'unauthenticated' | 'forbidden' | 'imam'>(
    initialAuthState
  );
  const [portal, setPortal] = useState<ImamPortalPayload | null>(initialPortal);

  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Refrigerator Form State
  const [foodAvailable, setFoodAvailable] = useState<boolean>(
    initialPortal?.refrigerator.food_available ?? false
  );
  const [mealsCount, setMealsCount] = useState<string>(
    initialPortal?.refrigerator.meals_count !== null &&
      initialPortal?.refrigerator.meals_count !== undefined
      ? String(initialPortal.refrigerator.meals_count)
      : ''
  );
  const [foodTypes, setFoodTypes] = useState<string>(
    initialPortal?.refrigerator.food_types ?? ''
  );
  const [notes, setNotes] = useState<string>(initialPortal?.refrigerator.notes ?? '');

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const syncFormFromPortal = (data: ImamPortalPayload) => {
    setFoodAvailable(data.refrigerator.food_available);
    setMealsCount(
      data.refrigerator.meals_count !== null && data.refrigerator.meals_count !== undefined
        ? String(data.refrigerator.meals_count)
        : ''
    );
    setFoodTypes(data.refrigerator.food_types ?? '');
    setNotes(data.refrigerator.notes ?? '');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/imam/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.portal) {
        setLoginError(data?.error || 'بيانات الدخول غير صحيحة');
        return;
      }

      setPortal(data.portal);
      syncFormFromPortal(data.portal);
      setAuthState('imam');
      setPassword('');
    } catch {
      setLoginError('تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portal) return;

    setIsSaving(true);
    setSaveMessage('');
    setSaveError('');

    try {
      const res = await fetch('/api/imam/refrigerator', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          food_available: foodAvailable,
          meals_count: foodAvailable && mealsCount.trim() !== '' ? Number(mealsCount) : null,
          food_types: foodAvailable && foodTypes.trim() !== '' ? foodTypes.trim() : null,
          notes: notes.trim() !== '' ? notes.trim() : null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.success || !data?.portal) {
        setSaveError(data?.error || 'تعذر حفظ التحديث، يرجى المحاولة مرة أخرى');
        return;
      }

      setPortal(data.portal);
      syncFormFromPortal(data.portal);
      setSaveMessage('تم حفظ التحديث بنجاح ونشر الحالة للمستفيدين');
    } catch {
      setSaveError('حدث خطأ أثناء حفظ البيانات');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/imam/logout', { method: 'POST' }).catch(() => {});
    setPortal(null);
    setAuthState('unauthenticated');
    setEmail('');
    setPassword('');
    setSaveMessage('');
    setSaveError('');
  };

  // ===================== STATE 1: LOGIN SCREEN =====================
  if (authState === 'unauthenticated') {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <WafferLogo size="md" showText={false} />
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <Moon className="w-3.5 h-3.5 text-emerald-700" />
                <span>بوابة مسؤولي ثلاجات الخير بالمساجد</span>
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 pt-1">
                إدارة ثلاجة الخير بالمسجد
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                سجّل الدخول باستخدام البريد الإلكتروني وكلمة المرور المقدمة من إدارة منصة وفّر
              </p>
            </div>
          </div>

          {loginError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                البريد الإلكتروني المخصص للإمام:
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="imam.alnoor@wevo.click"
                  dir="ltr"
                  autoComplete="email"
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-3 px-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                كلمة المرور:
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  autoComplete="current-password"
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-3 px-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-700 absolute left-3.5 top-3.5 cursor-pointer"
                  aria-label="إظهار أو إخفاء كلمة المرور"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-2xl font-bold text-sm shadow-sm transition cursor-pointer"
            >
              {isLoggingIn ? 'جاري التحقق والدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 flex flex-col items-center gap-2 text-center">
            <p className="text-[11px] text-slate-500">
              هذه البوابة مخصصة فقط لأئمة المساجد المعتمدين ولا تتيح التسجيل الذاتي.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة إلى شاشة الدخول الرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ===================== STATE 2: NON-IMAM ACCOUNT BLOCKED =====================
  if (authState === 'forbidden' || !portal) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 border border-red-200 mx-auto flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-black text-slate-900">الحساب غير مخوّل لهذه الصفحة</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              هذا الحساب غير مرتبط بأي ثلاجة مسجد. يرجى تسجيل الخروج والدخول بحساب الإمام المخصص من إدارة وفّر.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج والدخول بحساب آخر</span>
          </button>
        </div>
      </div>
    );
  }

  // ===================== STATE 3: DEDICATED IMAM FRIDGE PAGE =====================
  const currentlyAvailable = portal.refrigerator.food_available;

  return (
    <div className="min-h-screen w-full bg-slate-50 font-sans text-slate-900 pb-12">
      {/* Minimal Isolated Top Bar (Logout only — no links to rest of site) */}
      <header className="w-full bg-white border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <WafferLogo size="sm" showText={false} />
            <div>
              <span className="text-sm font-black text-slate-900 block leading-tight">
                {portal.mosque.name}
              </span>
              <span className="text-[11px] text-slate-500 block">
                إدارة ثلاجة الخير • {portal.imam.full_name}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </header>

      {/* Main Single-Purpose Console */}
      <main className="max-w-2xl mx-auto px-4 pt-6 space-y-5">
        {/* Mosque & Current Status Overview Card */}
        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                {portal.mosque.name}
              </h1>
              <p className="text-xs font-bold text-emerald-700">
                {portal.refrigerator.name}
              </p>
            </div>

            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-black border shrink-0 self-start ${
                currentlyAvailable
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {currentlyAvailable ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <XCircle className="w-4 h-4 text-slate-500" />
              )}
              <span>
                {currentlyAvailable ? 'الحالة الحالية: متوفر طعام' : 'الحالة الحالية: لا يوجد طعام'}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {portal.mosque.governorate} - {portal.mosque.area} ({portal.refrigerator.location_description})
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                آخر تحديث:{' '}
                <strong className="text-slate-800">
                  {formatJordanDateTime(portal.refrigerator.last_updated_at)}
                </strong>
              </span>
            </p>
          </div>
        </section>

        {/* Update Availability Form */}
        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs">
          <form onSubmit={handleSaveUpdate} className="space-y-6">
            {/* Option 1: Food Availability (Mandatory Choice) */}
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  1. حالة توفر الطعام في الثلاجة
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  اختر الحالة المناسبة ثم اضغط على زر «حفظ التحديث» في الأسفل
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFoodAvailable(true);
                    setSaveMessage('');
                  }}
                  className={`p-4 rounded-2xl border-2 text-right transition flex items-center justify-between gap-3 cursor-pointer ${
                    foodAvailable
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="block text-sm font-black">متوفر طعام</span>
                    <span className="block text-[11px] text-slate-600">
                      يوجد طعام متاح حالياً في الثلاجة
                    </span>
                  </div>
                  <CheckCircle2
                    className={`w-6 h-6 shrink-0 ${
                      foodAvailable ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFoodAvailable(false);
                    setSaveMessage('');
                  }}
                  className={`p-4 rounded-2xl border-2 text-right transition flex items-center justify-between gap-3 cursor-pointer ${
                    !foodAvailable
                      ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="block text-sm font-black">لا يوجد طعام</span>
                    <span
                      className={`block text-[11px] ${
                        !foodAvailable ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      الثلاجة فارغة حالياً
                    </span>
                  </div>
                  <XCircle
                    className={`w-6 h-6 shrink-0 ${
                      !foodAvailable ? 'text-white' : 'text-slate-300'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Option 2: Optional Details */}
            <div className="space-y-4 pt-5 border-t border-slate-100">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  2. تفاصيل إضافية (اختياري)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  يمكنك حفظ التحديث مباشرة دون تعبئة أي من الحقول التالية
                </p>
              </div>

              {foodAvailable && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      عدد الوجبات المتوفرة (اختياري):
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={mealsCount}
                      onChange={(e) => setMealsCount(e.target.value)}
                      placeholder="مثال: 3"
                      className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      نوع الطعام المتوفر (اختياري):
                    </label>
                    <input
                      type="text"
                      maxLength={250}
                      value={foodTypes}
                      onChange={(e) => setFoodTypes(e.target.value)}
                      placeholder="مثال: وجبات أرز ودجاج، خبز"
                      className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  ملاحظات إضافية (اختياري):
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: الثلاجة مفتوحة حتى بعد صلاة العشاء"
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Feedback Banners */}
            {saveError && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveMessage && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{saveMessage}</span>
              </div>
            )}

            {/* Primary Save Button */}
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-2xl font-black text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Save className="w-5 h-5" />
              <span>{isSaving ? 'جاري حفظ التحديث...' : 'حفظ التحديث'}</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
