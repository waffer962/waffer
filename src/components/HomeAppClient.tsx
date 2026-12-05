'use client';

import React from 'react';
import Link from 'next/link';
import { AppProvider, useApp } from '@/lib/store/app-context';
import { SplashScreen } from '@/components/screens/SplashScreen';
import { LoginScreen } from '@/components/screens/LoginScreen';
import { AdminLoginScreen } from '@/components/screens/AdminLoginScreen';
import { RoleSelectScreen } from '@/components/screens/RoleSelectScreen';
import { CustomerScreen } from '@/components/screens/CustomerScreen';
import { StoreScreen } from '@/components/screens/StoreScreen';
import { AdminScreen } from '@/components/screens/AdminScreen';
import { StaffScreen } from '@/components/screens/StaffScreen';

function AppContent() {
  const { currentScreen } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 selection:bg-emerald-600 selection:text-white">
      {/* Main Interactive Screen */}
      <main className="flex-1 w-full flex flex-col">
        {currentScreen === 'login' && <LoginScreen />}
        {currentScreen === 'admin_login' && <AdminLoginScreen />}
        {currentScreen === 'customer' && <CustomerScreen />}
        {currentScreen === 'store' && <StoreScreen />}
        {currentScreen === 'admin' && <AdminScreen />}
        {currentScreen === 'staff' && <StaffScreen />}
        {currentScreen === 'role_select' && <RoleSelectScreen />}
        {currentScreen === 'splash' && <SplashScreen />}
      </main>

      {/* Clean Crawl-Accessible Navigation Footer */}
      <footer
        aria-label="روابط منصة وفّر العامة"
        className="w-full bg-white border-t border-slate-200/80 py-3 px-4 text-center text-[11px] text-slate-500"
      >
        <nav className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          <span className="font-bold text-slate-700">وفّـر الأردن | Waffer Jordan</span>
          <Link href="/offers" className="hover:text-emerald-700 font-medium transition">
            عروض التوفير اليومية
          </Link>
          <Link href="/charity" className="hover:text-emerald-700 font-medium transition">
            ثلاجات الخير في المساجد
          </Link>
          <Link href="/stores" className="hover:text-emerald-700 font-medium transition">
            المتاجر الشريكة
          </Link>
          <Link href="/about" className="hover:text-emerald-700 font-medium transition">
            عن المنصة
          </Link>
          <Link href="/faq" className="hover:text-emerald-700 font-medium transition">
            الأسئلة الشائعة
          </Link>
          <Link href="/privacy" className="hover:text-emerald-700 font-medium transition">
            سياسة الخصوصية
          </Link>
          <Link href="/terms" className="hover:text-emerald-700 font-medium transition">
            الشروط والأحكام
          </Link>
        </nav>
      </footer>
    </div>
  );
}

export const HomeAppClient: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};
