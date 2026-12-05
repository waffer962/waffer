'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminCharityRefrigerator } from '@/types/charity';
import { ALL_JORDAN_GOVERNORATES, formatJordanDateTime } from '@/lib/data/charity-data';
import {
  Plus,
  Trash2,
  X,
  UserPlus,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building2,
  RefreshCw,
} from 'lucide-react';

export const AdminCharityManager: React.FC = () => {
  const [refrigerators, setRefrigerators] = useState<AdminCharityRefrigerator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [needsAdminKey, setNeedsAdminKey] = useState(false);
  const [source, setSource] = useState<'supabase' | 'fallback'>('supabase');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Add Mosque & Refrigerator Form State
  const [isAddMosqueOpen, setIsAddMosqueOpen] = useState(false);
  const [mosqueName, setMosqueName] = useState('');
  const [governorate, setGovernorate] = useState('عمان');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [locationDescription, setLocationDescription] = useState('');
  const [refrigeratorName, setRefrigeratorName] = useState('');

  // Create & Assign Imam Account Form State
  const [isAddImamOpen, setIsAddImamOpen] = useState(false);
  const [selectedMosqueId, setSelectedMosqueId] = useState('');
  const [imamFullName, setImamFullName] = useState('');
  const [imamEmail, setImamEmail] = useState('');
  const [imamPassword, setImamPassword] = useState('');
  const [createdImamNotice, setCreatedImamNotice] = useState<{
    email: string;
    fullName: string;
    mosqueName: string;
  } | null>(null);

  const applyLoadedPayload = useCallback(
    (data: {
      refrigerators?: AdminCharityRefrigerator[];
      needsAdminKey?: boolean;
      source?: 'supabase' | 'fallback';
    }) => {
      setRefrigerators(data.refrigerators || []);
      setNeedsAdminKey(Boolean(data.needsAdminKey));
      setSource(data.source === 'fallback' ? 'fallback' : 'supabase');
      const firstUnassigned = (data.refrigerators || []).find(
        (r: AdminCharityRefrigerator) => !r.imam_assignment
      );
      if (firstUnassigned) {
        setSelectedMosqueId(firstUnassigned.mosque_id);
      } else if (data.refrigerators?.[0]) {
        setSelectedMosqueId(data.refrigerators[0].mosque_id);
      }
    },
    []
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/mosques', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.success) {
        applyLoadedPayload(data);
      } else {
        setErrorMsg(data?.error || 'تعذر تحميل بيانات المساجد');
      }
    } catch {
      setErrorMsg('حدث خطأ أثناء الاتصال بالخادم');
    } finally {
      setIsLoading(false);
    }
  }, [applyLoadedPayload]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/mosques', { cache: 'no-store' })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data?.success) {
          applyLoadedPayload(data);
        } else {
          setErrorMsg(data?.error || 'تعذر تحميل بيانات المساجد');
        }
      })
      .catch(() => {
        if (active) setErrorMsg('حدث خطأ أثناء الاتصال بالخادم');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoadedPayload]);

  const handleAddMosque = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');

    try {
      const res = await fetch('/api/admin/mosques', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mosque_name: mosqueName.trim(),
          governorate,
          area: area.trim(),
          address: address.trim(),
          location_description: locationDescription.trim(),
          refrigerator_name: refrigeratorName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'تعذر إضافة المسجد');
        return;
      }

      setFeedbackMsg(`تمت إضافة ${mosqueName} وثلاجة الخير بنجاح.`);
      setIsAddMosqueOpen(false);
      setMosqueName('');
      setArea('');
      setAddress('');
      setLocationDescription('');
      setRefrigeratorName('');
      await loadData();
    } catch {
      setErrorMsg('حدث خطأ أثناء حفظ المسجد');
    }
  };

  const handleCreateImam = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');
    setCreatedImamNotice(null);

    try {
      const res = await fetch('/api/admin/imams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mosque_id: selectedMosqueId,
          full_name: imamFullName.trim(),
          email: imamEmail.trim().toLowerCase(),
          password: imamPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'تعذر إنشاء حساب الإمام');
        return;
      }

      const targetMosque = refrigerators.find((r) => r.mosque_id === selectedMosqueId);
      setCreatedImamNotice({
        email: imamEmail.trim().toLowerCase(),
        fullName: imamFullName.trim(),
        mosqueName: targetMosque?.mosque_name || 'المسجد',
      });
      setIsAddImamOpen(false);
      setImamFullName('');
      setImamEmail('');
      setImamPassword('');
      await loadData();
    } catch {
      setErrorMsg('حدث خطأ أثناء إنشاء حساب الإمام');
    }
  };

  const handleToggleAvailability = async (fridgeId: string, nextAvailable: boolean) => {
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await fetch('/api/admin/mosques', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refrigerator_id: fridgeId,
          food_available: nextAvailable,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'تعذر تحديث الحالة');
        return;
      }
      setFeedbackMsg('تم تحديث حالة الثلاجة بنجاح.');
      await loadData();
    } catch {
      setErrorMsg('حدث خطأ أثناء التحديث');
    }
  };

  const handleDeleteMosque = async (mosqueId: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف "${name}" وثلاجته وحساب الإمام المرتبط به؟`)) return;
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/mosques?mosqueId=${encodeURIComponent(mosqueId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'تعذر الحذف');
        return;
      }
      setFeedbackMsg(`تم حذف ${name} بنجاح.`);
      await loadData();
    } catch {
      setErrorMsg('حدث خطأ أثناء الحذف');
    }
  };

  const handleDeleteImam = async (assignmentId: string, email: string) => {
    if (!confirm(`هل أنت متأكد من إلغاء ربط وحذف حساب الإمام (${email})؟`)) return;
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/imams?id=${encodeURIComponent(assignmentId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'تعذر حذف حساب الإمام');
        return;
      }
      setFeedbackMsg('تم حذف حساب الإمام وإلغاء صلاحية دخوله.');
      await loadData();
    } catch {
      setErrorMsg('حدث خطأ أثناء الحذف');
    }
  };

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 text-white space-y-6 shadow-xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">
              إدارة ثلاجات الخير وأئمة المساجد
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              إضافة المساجد، إنشاء حسابات الأئمة الخاصة من الإدارة، ومتابعة التحديثات المباشرة في Supabase
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>تحديث</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsAddMosqueOpen(true);
              setIsAddImamOpen(false);
            }}
            className="py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مسجد وثلاجة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsAddImamOpen(true);
              setIsAddMosqueOpen(false);
            }}
            className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>إنشاء حساب إمام لـ مسجد</span>
          </button>
        </div>
      </div>

      {/* Config Alert if Secret Key / SQL Pending */}
      {(needsAdminKey || source === 'fallback') && (
        <div className="p-4 bg-amber-950/60 border border-amber-700/70 rounded-2xl text-xs text-amber-200 space-y-1.5">
          <div className="font-bold flex items-center gap-1.5 text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>إعداد قاعدة البيانات ومفتاح الخدمة في Supabase</span>
          </div>
          <p className="leading-relaxed">
            {source === 'fallback'
              ? 'جداول المساجد (mosques, charity_refrigerators, mosque_imam_assignments) لم تُفعّل بعد في قاعدة بيانات Supabase. نفّذ ملف supabase/migrations/20261205_mosque_refrigerators_imams.sql في محرر SQL.'
              : 'تم الاتصال بقاعدة بيانات Supabase بنجاح.'}{' '}
            {needsAdminKey &&
              'ولإنشاء حسابات الأئمة وإدارة المساجد من هنا تلقائياً، أضف متغير SUPABASE_SECRET_KEY في إعدادات الخادم (.env.local / Hostinger).'}
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-red-950/70 border border-red-700/70 rounded-2xl text-red-200 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedbackMsg && (
        <div className="p-3.5 bg-emerald-950/70 border border-emerald-700/70 rounded-2xl text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {createdImamNotice && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-600/60 rounded-2xl text-xs space-y-1.5">
          <div className="font-black text-emerald-300">
            تم إنشاء حساب الإمام وربطه بمسجد {createdImamNotice.mosqueName} بنجاح
          </div>
          <p className="text-slate-200">
            البريد المخصص للإمام: <strong dir="ltr">{createdImamNotice.email}</strong>
          </p>
          <p className="text-slate-300">
            رابط دخول الإمام المباشر:{' '}
            <strong dir="ltr" className="text-emerald-300">
              https://wevo.click/imam
            </strong>
          </p>
        </div>
      )}

      {/* ===================== FORM 1: ADD MOSQUE & REFRIGERATOR ===================== */}
      {isAddMosqueOpen && (
        <form
          onSubmit={handleAddMosque}
          className="bg-slate-800/90 border border-slate-700 p-5 rounded-3xl space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <span className="font-bold text-sm text-emerald-400">
              إضافة مسجد وثلاجة خير جديدة
            </span>
            <button
              type="button"
              onClick={() => setIsAddMosqueOpen(false)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">اسم المسجد:</label>
              <input
                type="text"
                required
                value={mosqueName}
                onChange={(e) => setMosqueName(e.target.value)}
                placeholder="مثال: مسجد النور"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">المحافظة:</label>
              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {ALL_JORDAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">المنطقة / الحي:</label>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="مثال: العبدلي"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">العنوان الدقيق للمسجد:</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="مثال: شارع الملك حسين، العبدلي، عمان"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">مكان الثلاجة داخل/قرب المسجد:</label>
              <input
                type="text"
                value={locationDescription}
                onChange={(e) => setLocationDescription(e.target.value)}
                placeholder="مثال: الساحة الخارجية بجانب المدخل الرئيسي"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">اسم الثلاجة (اختياري):</label>
            <input
              type="text"
              value={refrigeratorName}
              onChange={(e) => setRefrigeratorName(e.target.value)}
              placeholder="مثال: ثلاجة خير مسجد النور"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-700">
            <button
              type="button"
              onClick={() => setIsAddMosqueOpen(false)}
              className="py-2 px-4 rounded-xl bg-slate-700 text-slate-200 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              حفظ المسجد والثلاجة
            </button>
          </div>
        </form>
      )}

      {/* ===================== FORM 2: CREATE IMAM ACCOUNT ===================== */}
      {isAddImamOpen && (
        <form
          onSubmit={handleCreateImam}
          className="bg-slate-800/90 border border-slate-700 p-5 rounded-3xl space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-700 pb-2">
            <span className="font-bold text-sm text-emerald-400">
              إنشاء حساب إمام مسجد وتعيينه على ثلاجة الخير
            </span>
            <button
              type="button"
              onClick={() => setIsAddImamOpen(false)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">المسجد وثلاجته:</label>
              <select
                required
                value={selectedMosqueId}
                onChange={(e) => setSelectedMosqueId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {refrigerators.map((r) => (
                  <option key={r.mosque_id} value={r.mosque_id}>
                    {r.mosque_name} ({r.governorate} - {r.area})
                    {r.imam_assignment ? ' — مُعيّن بالفعل' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">اسم الإمام أو المسؤول:</label>
              <input
                type="text"
                required
                value={imamFullName}
                onChange={(e) => setImamFullName(e.target.value)}
                placeholder="مثال: إمام مسجد النور"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                البريد الإلكتروني المخصص للإمام:
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={imamEmail}
                onChange={(e) => setImamEmail(e.target.value)}
                placeholder="imam.alnoor@wevo.click"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">
                كلمة المرور المخصصة للدخول (6 أحرف فأكثر):
              </label>
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={imamPassword}
                onChange={(e) => setImamPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-700">
            <button
              type="button"
              onClick={() => setIsAddImamOpen(false)}
              className="py-2 px-4 rounded-xl bg-slate-700 text-slate-200 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="py-2 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              إنشاء الحساب وربطه بالمسجد
            </button>
          </div>
        </form>
      )}

      {/* ===================== MOSQUES & IMAMS TABLE ===================== */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-950 text-slate-400 text-[11px] font-bold">
            <tr>
              <th className="p-3">المسجد والثلاجة</th>
              <th className="p-3">الموقع</th>
              <th className="p-3">حالة الطعام الحالية</th>
              <th className="p-3">الإمام المسؤول</th>
              <th className="p-3">آخر تحديث</th>
              <th className="p-3">تحديث الحالة</th>
              <th className="p-3 text-center">إدارة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 bg-slate-900/60 font-medium">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-400">
                  جاري تحميل بيانات المساجد من قاعدة البيانات...
                </td>
              </tr>
            ) : refrigerators.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-400">
                  لا توجد مساجد مسجلة حالياً
                </td>
              </tr>
            ) : (
              refrigerators.map((fridge) => (
                <tr key={fridge.id} className="hover:bg-slate-800/40 transition">
                  <td className="p-3">
                    <div className="font-bold text-white">{fridge.mosque_name}</div>
                    <div className="text-[11px] text-emerald-400">{fridge.refrigerator_name}</div>
                  </td>

                  <td className="p-3">
                    <div>
                      {fridge.governorate} - {fridge.area}
                    </div>
                    <div className="text-[10px] text-slate-400">{fridge.location_description}</div>
                  </td>

                  <td className="p-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${fridge.food_available
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                    >
                      {fridge.food_available ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span>
                        {fridge.food_available
                          ? fridge.meals_count
                            ? `متوفر (${fridge.meals_count} وجبة)`
                            : 'متوفر طعام'
                          : 'لا يوجد طعام'}
                      </span>
                    </span>
                  </td>

                  <td className="p-3">
                    {fridge.imam_assignment ? (
                      <div>
                        <div className="font-bold text-slate-100">
                          {fridge.imam_assignment.full_name}
                        </div>
                        <div className="text-[11px] text-emerald-400 font-mono" dir="ltr">
                          {fridge.imam_assignment.email}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteImam(
                              fridge.imam_assignment!.id,
                              fridge.imam_assignment!.email
                            )
                          }
                          className="text-[10px] text-red-400 hover:underline mt-0.5 cursor-pointer"
                        >
                          إلغاء وحذف حساب الإمام
                        </button>
                      </div>
                    ) : (
                      <span className="text-amber-300 text-[11px]">لم يُعيّن إمام بعد</span>
                    )}
                  </td>

                  <td className="p-3 text-[11px] text-slate-300">
                    {formatJordanDateTime(fridge.last_updated_at)}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(fridge.id, true)}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-950 hover:bg-emerald-900 border border-emerald-700 text-emerald-300 cursor-pointer"
                      >
                        متوفر طعام
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(fridge.id, false)}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 cursor-pointer"
                      >
                        فارغة
                      </button>
                    </div>
                  </td>

                  <td className="p-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteMosque(fridge.mosque_id, fridge.mosque_name)}
                      className="p-1.5 text-red-400 hover:text-white rounded-lg hover:bg-red-950 cursor-pointer transition"
                      title="حذف المسجد"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
