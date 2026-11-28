"use client";

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export default function DevAuthSwitcher() {
  const { user, switchRole, logout, isLoading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (isLoading) {
    return <div className="fixed bottom-4 right-4 bg-black/90 text-yellow-400 p-4 rounded-lg z-50 shadow-xl border border-neutral-800">Loading...</div>;
  }

  // Minimised to a small pill so it doesn't cover the page on phones
  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="fixed bottom-4 right-4 z-50 bg-neutral-950 border border-neutral-800 rounded-full px-3 py-2 text-xs text-white shadow-2xl flex items-center gap-2 cursor-pointer"
      >
        <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
        Dev: {user.role} ({user.tier})
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-neutral-950 border border-neutral-800 p-4 rounded-xl shadow-2xl z-50 text-sm w-72 max-w-[calc(100vw-2rem)] text-white">
      <h3 className="font-semibold text-white mb-1 flex items-center justify-between">
        <span>Dev: Role Switcher</span>
        <button
          onClick={() => setCollapsed(true)}
          aria-label="Minimise role switcher"
          className="text-neutral-400 hover:text-white text-xs px-1.5 rounded cursor-pointer"
        >
          —
        </button>
      </h3>
      <div className="mb-3 text-xs text-neutral-400">
        Current: <span className="font-bold text-yellow-400">{user.role} ({user.tier})</span>
      </div>
      
      <div className="space-y-1.5">
        <button 
          onClick={logout}
          className={`w-full py-1.5 px-2.5 rounded text-left text-xs transition border cursor-pointer ${
            user.role === 'user' && user.tier === 'free'
              ? 'bg-yellow-400/10 border-yellow-400/40 text-yellow-400 font-bold'
              : 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300'
          }`}
        >
          👤 Anonymous (Free)
        </button>
        <button 
          onClick={() => switchRole('user', 'premium')}
          className={`w-full py-1.5 px-2.5 rounded text-left text-xs transition border cursor-pointer ${
            user.role === 'user' && user.tier === 'premium'
              ? 'bg-yellow-400/10 border-yellow-400/40 text-yellow-400 font-bold'
              : 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300'
          }`}
        >
          ⭐ Premium User
        </button>
        <button 
          onClick={() => switchRole('business', 'free')}
          className={`w-full py-1.5 px-2.5 rounded text-left text-xs transition border cursor-pointer ${
            user.role === 'business' && user.tier === 'free'
              ? 'bg-yellow-400/10 border-yellow-400/40 text-yellow-400 font-bold'
              : 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300'
          }`}
        >
          🏪 Business (Free)
        </button>
        <button 
          onClick={() => switchRole('business', 'business_pro')}
          className={`w-full py-1.5 px-2.5 rounded text-left text-xs transition border cursor-pointer ${
            user.role === 'business' && user.tier === 'business_pro'
              ? 'bg-yellow-400/10 border-yellow-400/40 text-yellow-400 font-bold'
              : 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300'
          }`}
        >
          🚀 Business Pro
        </button>
      </div>
    </div>
  );
}
