"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import {
  BarChart3,
  Image as ImageIcon,
  Zap,
  Upload,
  TrendingUp,
  Users,
  MapPin,
  Lock,
  CalendarCheck,
  ArrowLeft,
} from 'lucide-react';
import ReservationsManager from '@/components/business/ReservationsManager';
import useBusinessReservations from '@/components/business/useBusinessReservations';
import Toast from '@/components/Toast';

const SPONSORED_PRICE_PER_DAY = 5; // € per day (business plan, Section 5.2)

const TABS = [
  { id: 'overview', label: 'Analytics Overview', short: 'Overview', icon: BarChart3 },
  { id: 'reservations', label: 'Reservations', short: 'Reservations', icon: CalendarCheck },
  { id: 'highlights', label: 'Manage Highlights', short: 'Highlights', icon: ImageIcon },
  { id: 'promote', label: 'Promote Locale', short: 'Promote', icon: Zap },
];

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-lg bg-yellow-400/10 border border-yellow-400/40 flex items-center justify-center text-yellow-400">
        <MapPin className="w-4 h-4" />
      </div>
      <span className="font-bold text-white text-xl tracking-tight">
        Crowd<span className="text-yellow-400">ani</span>
      </span>
    </div>
  );
}

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-yellow-400 text-black text-[10px] font-bold font-mono flex items-center justify-center">
      {count}
    </span>
  );
}

export default function BusinessDashboard() {
  const { user, isBusiness, isBusinessPro } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [sponsoredDays, setSponsoredDays] = useState(3);
  const [toast, setToast] = useState(null);
  const reservationsData = useBusinessReservations(isBusiness ? user?.id : null);

  const showMessage = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!isBusiness) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-4 sm:p-6">
        <div className="text-center max-w-md w-full bg-neutral-900 p-6 sm:p-8 rounded-2xl shadow-xl border border-neutral-800 text-white">
          <div className="w-12 h-12 rounded-full bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-yellow-400 mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mb-3">Access Denied</h2>
          <p className="text-neutral-400 text-sm leading-relaxed">
            This dashboard is strictly for verified business owners. Please log in with a business account or claim a venue first.
          </p>
        </div>
      </div>
    );
  }

  const pendingCount = reservationsData.pendingCount;

  const planCard = (
    <div className="px-3.5 py-4 bg-neutral-950 rounded-xl border border-neutral-800">
      <p className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider mb-1">CURRENT PLAN</p>
      <p className="text-sm font-bold text-white">{isBusinessPro ? 'Business Pro' : 'Business Free'}</p>
      {!isBusinessPro && (
        <button className="mt-3 w-full text-xs bg-yellow-400 hover:bg-yellow-300 text-black py-2 rounded-lg font-bold transition shadow-sm cursor-pointer">
          Upgrade to Pro · €19/month
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 lg:flex">
      <Toast toast={toast} />

      {/* Mobile / tablet: top bar + scrollable tabs */}
      <div className="lg:hidden sticky top-0 z-30 bg-neutral-900/95 backdrop-blur border-b border-neutral-800">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <Logo />
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 border border-neutral-800 rounded-md px-2 py-1">
              {isBusinessPro ? 'Pro' : 'Free'}
            </span>
            <Link
              href="/"
              aria-label="Back to map"
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto scrollbar-none px-3 pb-2" aria-label="Dashboard sections">
          {TABS.map(({ id, short, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                activeTab === id
                  ? 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 font-semibold'
                  : 'text-neutral-400 border border-transparent hover:text-white hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {short}
              {id === 'reservations' && pendingCount > 0 && (
                <span className="min-w-4 h-4 px-1 rounded-full bg-yellow-400 text-black text-[9px] font-bold font-mono flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Desktop: sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-neutral-900 border-r border-neutral-800 p-4 sticky top-0 h-screen">
        <div className="mb-8 px-2 mt-2">
          <Logo />
        </div>

        <nav className="space-y-1" aria-label="Dashboard sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeTab === id
                  ? 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 font-semibold'
                  : 'text-neutral-400 border border-transparent hover:text-white hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {id === 'reservations' && <CountBadge count={pendingCount} />}
            </button>
          ))}
        </nav>

        <div className="mt-8">{planCard}</div>

        <Link
          href="/"
          className="mt-auto flex items-center gap-2 px-3 py-2 text-xs text-neutral-400 hover:text-white font-mono transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to map
        </Link>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 lg:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight break-words">Welcome, {user.name}</h1>
          <p className="text-neutral-400 text-sm mt-1">Manage your venue presence and drive foot traffic.</p>
        </header>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6">
              <div className="bg-neutral-900 p-5 lg:p-6 rounded-2xl border border-neutral-800 shadow-sm">
                <div className="flex items-center gap-3 text-neutral-400 mb-2">
                  <Users className="w-5 h-5 text-yellow-400" />
                  <span className="text-xs font-mono uppercase tracking-wider">Total Profile Views</span>
                </div>
                <div className="text-2xl lg:text-3xl font-bold text-white font-mono">12,450</div>
                <p className="text-yellow-400 text-xs mt-2 flex items-center gap-1 font-mono">
                  <TrendingUp className="w-3.5 h-3.5" /> +14% this week
                </p>
              </div>

              <div className="bg-neutral-900 p-5 lg:p-6 rounded-2xl border border-neutral-800 shadow-sm">
                <div className="flex items-center gap-3 text-neutral-400 mb-2">
                  <MapPin className="w-5 h-5 text-yellow-400" />
                  <span className="text-xs font-mono uppercase tracking-wider">Click-to-Directions</span>
                </div>
                <div className="text-2xl lg:text-3xl font-bold text-white font-mono">842</div>
                <p className="text-yellow-400 text-xs mt-2 flex items-center gap-1 font-mono">
                  <TrendingUp className="w-3.5 h-3.5" /> +5% this week
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('reservations')}
                className="text-left bg-neutral-900 p-5 lg:p-6 rounded-2xl border border-neutral-800 shadow-sm hover:border-yellow-400/40 transition cursor-pointer"
              >
                <div className="flex items-center gap-3 text-neutral-400 mb-2">
                  <CalendarCheck className="w-5 h-5 text-yellow-400" />
                  <span className="text-xs font-mono uppercase tracking-wider">Reservations to review</span>
                </div>
                <div className="text-2xl lg:text-3xl font-bold text-white font-mono">
                  {reservationsData.mode === 'loading' ? '–' : pendingCount}
                </div>
                <p className="text-yellow-400 text-xs mt-2 font-mono">Open reservations →</p>
              </button>

              <div className="bg-neutral-900 p-5 lg:p-6 rounded-2xl border border-neutral-800 shadow-sm relative overflow-hidden">
                {!isBusinessPro && (
                  <div className="absolute inset-0 bg-neutral-950/85 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center z-10">
                    <Lock className="w-6 h-6 text-yellow-400 mb-2" />
                    <p className="text-xs font-bold text-white">Advanced Analytics Locked</p>
                    <p className="text-[10px] text-neutral-400 mt-0.5">Upgrade to Business Pro</p>
                  </div>
                )}
                <div className="flex items-center gap-3 text-neutral-400 mb-2">
                  <BarChart3 className="w-5 h-5 text-yellow-400" />
                  <span className="text-xs font-mono uppercase tracking-wider">Competitor Benchmarking</span>
                </div>
                <div className="text-2xl lg:text-3xl font-bold text-white font-mono">Top 10%</div>
                <p className="text-neutral-400 text-xs mt-2 font-mono">in your category</p>
              </div>
            </div>

            {/* Plan card lives in the sidebar on desktop */}
            <div className="lg:hidden max-w-sm">{planCard}</div>
          </div>
        )}

        {activeTab === 'reservations' && (
          <ReservationsManager data={reservationsData} showMessage={showMessage} />
        )}

        {activeTab === 'highlights' && (
          <div className="bg-neutral-900 p-4 sm:p-6 rounded-2xl border border-neutral-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">Your Highlights</h3>
                <p className="text-xs text-neutral-400 mt-0.5">Upload photos and short videos to attract visitors.</p>
              </div>
              <button className="flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-black px-4 py-2 rounded-xl text-xs font-bold font-mono transition cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload New
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="aspect-square bg-neutral-950 rounded-xl border border-dashed border-neutral-800 flex flex-col items-center justify-center text-neutral-400 hover:border-yellow-400/50 hover:text-white cursor-pointer transition p-2 text-center">
                <Upload className="w-7 h-7 sm:w-8 sm:h-8 mb-2 text-neutral-500" />
                <span className="text-xs font-semibold">Drop image here</span>
              </div>

              {/* Media images */}
              <div className="aspect-square bg-neutral-950 rounded-xl overflow-hidden relative group border border-neutral-800">
                <img src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=300&q=80" alt="Highlight" className="w-full h-full object-cover" />
                {/* Always visible on touch screens, on hover with a mouse */}
                <div className="absolute inset-0 bg-black/60 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex items-end lg:items-center justify-center p-2">
                  <button className="text-white text-xs font-bold bg-red-600 px-3 py-1 rounded cursor-pointer">Delete</button>
                </div>
              </div>
            </div>

            {!isBusinessPro && (
              <div className="mt-6 bg-neutral-950 border border-neutral-800 p-4 rounded-xl flex items-start gap-3">
                <Zap className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-white">Unlock Unlimited Video Reels</h4>
                  <p className="text-xs text-neutral-400 mt-1">Free business accounts are limited to standard photos. Upgrade to Business Pro to upload immersive videos and unlimited highlights.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'promote' && (
          <div className="bg-neutral-900 p-4 sm:p-6 rounded-2xl border border-neutral-800 shadow-sm max-w-2xl">
            <h3 className="text-xl font-bold text-white mb-2">Promote Your Locale</h3>
            <p className="text-neutral-400 text-xs mb-6 sm:mb-8">Boost your visibility in search and nearby discovery. Promoted venues appear at the top of category searches.</p>

            <div className="border border-yellow-400/40 bg-neutral-950 rounded-2xl p-4 sm:p-6">
              <h4 className="text-lg font-bold text-white">Sponsored Placement</h4>
              <p className="text-neutral-400 text-xs mt-1 mb-4">Your venue appears higher in search and nearby results, always labelled &lsquo;Sponsorizzato&rsquo;.</p>
              <div className="flex items-end gap-2 mb-6">
                <span className="text-3xl font-bold text-yellow-400 font-mono">€{SPONSORED_PRICE_PER_DAY}</span>
                <span className="text-neutral-400 text-xs pb-1">/ day</span>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label htmlFor="sponsored-days" className="text-xs font-mono uppercase text-neutral-400 tracking-wider">Number of days</label>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <input
                      id="sponsored-days"
                      type="number"
                      min={1}
                      max={30}
                      value={sponsoredDays}
                      onChange={(e) => setSponsoredDays(Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                      className="w-24 px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-lg text-sm text-white"
                    />
                    <span className="text-sm text-neutral-300 font-mono">
                      Total: <span className="font-bold text-yellow-400">€{sponsoredDays * SPONSORED_PRICE_PER_DAY}</span>
                    </span>
                  </div>
                </div>
              </div>

              <button className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-bold font-mono py-2.5 rounded-xl transition cursor-pointer">
                Sponsor for {sponsoredDays} {sponsoredDays === 1 ? 'day' : 'days'}
              </button>
            </div>

            <div className="mt-6 sm:mt-8 p-4 bg-neutral-950 rounded-xl text-xs text-neutral-400 border border-neutral-800">
              <strong className="text-yellow-400 flex items-center gap-1.5"><Lock className="w-3 h-3" /> Note on Trust:</strong>
              Promotions only affect your visibility and ranking. You cannot pay to alter your live Crowd Score.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
