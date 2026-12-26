import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  MapPin,
  Menu,
  Moon,
  RefreshCw,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppPage, UserRole } from '../types';
import { LOCALITY_PRESETS } from '../services/locationService';

const PRIMARY_LINKS: { id: AppPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'explore', label: 'Explore' },
  { id: 'craveiq', label: 'CraveIQ' },
  { id: 'restaurants', label: 'Restaurants' },
  { id: 'orders', label: 'My Orders' },
  { id: 'foodlens', label: 'FoodLens' },
  { id: 'return-connect', label: 'Return Connect' },
  { id: 'profile', label: 'Profile' },
];

const ROLE_OPTIONS: { id: UserRole; label: string }[] = [
  { id: 'customer', label: 'Customer' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'delivery', label: 'Delivery Partner' },
  { id: 'admin', label: 'Admin' },
];

export const Navbar: React.FC = () => {
  const {
    page,
    navigate,
    searchQuery,
    setSearchQuery,
    location,
    locationLoading,
    refreshLocation,
    setManualLocality,
    cartCount,
    setCartOpen,
    theme,
    toggleTheme,
    role,
    setRole,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [locMenuOpen, setLocMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const locRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (locRef.current && !locRef.current.contains(e.target as Node)) setLocMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) setRoleOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate('explore');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/92 dark:bg-[#121214]/92 backdrop-blur-md border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            if (role !== 'customer') setRole('customer');
            else navigate('home');
          }}
          className="font-display text-xl font-bold tracking-tight text-[#1A1A1D] dark:text-[#F5F2EB] whitespace-nowrap shrink-0 cursor-pointer"
        >
          TRUFFISTA
        </button>

        {/* Primary Desktop Links */}
        <nav className="hidden xl:flex items-center gap-5 text-[13px] font-medium" aria-label="Primary navigation">
          {PRIMARY_LINKS.map((link) => {
            const active =
              page === link.id ||
              (link.id === 'restaurants' && page === 'restaurant-detail') ||
              (link.id === 'explore' && page === 'dish-detail');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => navigate(link.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E86A50] text-[#1A1A1D] dark:text-[#F5F2EB]'
                    : 'border-transparent text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 hover:text-[#1A1A1D] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Location Switcher */}
          <div className="relative" ref={locRef}>
            <button
              type="button"
              onClick={() => setLocMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#1A1A1D] dark:text-[#F5F2EB] hover:bg-[#EAE5DC]/70 dark:hover:bg-[#F5F2EB]/8 transition-colors max-w-[165px] cursor-pointer"
              title="Live GPS Location"
            >
              <MapPin className="w-3.5 h-3.5 text-[#E86A50] shrink-0" />
              <span className="truncate">{location.locality}</span>
              <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
            </button>

            {locMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 shadow-xl p-4 z-50">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10">
                  <div>
                    <p className="text-xs font-semibold text-[#1A1A1D] dark:text-[#F5F2EB]">
                      {location.locality}
                    </p>
                    <p className="text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 tabular-nums mt-0.5">
                      {location.source === 'gps' && location.permission === 'granted'
                        ? `Live GPS · ±${location.accuracy ?? '—'}m`
                        : location.source === 'manual'
                        ? 'Manual neighborhood'
                        : location.permission === 'denied'
                        ? 'Approximate pin (enable browser location for exact GPS)'
                        : 'Acquiring live GPS…'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => refreshLocation(false)}
                    disabled={locationLoading}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] hover:bg-[#E86A50] dark:hover:bg-[#E86A50] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${locationLoading ? 'animate-spin' : ''}`} />
                    {location.permission === 'denied' ? 'Retry GPS' : 'GPS'}
                  </button>
                </div>
                <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 font-medium mt-3 mb-2">
                  Switch neighborhood manually
                </p>
                <div className="grid grid-cols-1 gap-1">
                  {LOCALITY_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setManualLocality(preset);
                        setLocMenuOpen(false);
                      }}
                      className={`text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        location.locality === preset.name
                          ? 'bg-[#E86A50]/12 text-[#E86A50] font-medium'
                          : 'hover:bg-[#EAE5DC]/60 dark:hover:bg-[#F5F2EB]/6 text-[#1A1A1D] dark:text-[#F5F2EB]'
                      }`}
                    >
                      <span>{preset.name}</span>
                      <span className="opacity-60">{preset.city}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Search Toggle */}
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Global search"
            className="p-2 rounded-lg text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75 hover:bg-[#EAE5DC]/70 dark:hover:bg-[#F5F2EB]/8 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Role Switcher */}
          <div className="relative hidden md:block" ref={roleRef}>
            <button
              type="button"
              onClick={() => setRoleOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-xs font-medium text-[#1A1A1D] dark:text-[#F5F2EB] hover:border-[#E86A50] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>{ROLE_OPTIONS.find((r) => r.id === role)?.label}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
            {roleOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 shadow-xl p-1.5 z-50">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setRole(opt.id);
                      setRoleOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      role === opt.id
                        ? 'bg-[#E86A50]/12 text-[#E86A50]'
                        : 'text-[#1A1A1D] dark:text-[#F5F2EB] hover:bg-[#EAE5DC]/60 dark:hover:bg-[#F5F2EB]/6'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75 hover:bg-[#EAE5DC]/70 dark:hover:bg-[#F5F2EB]/8 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E86A50]" />
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
                  <span className="text-xs font-semibold">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] text-[#E86A50] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.targetPage) navigate(n.targetPage, { ticketId: n.targetId });
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-[#FAF7F2] dark:hover:bg-[#141923]/60 transition-colors cursor-pointer ${
                        !n.read ? 'bg-[#E86A50]/[0.05]' : ''
                      }`}
                    >
                      <p className="text-xs font-medium text-[#1A1A1D] dark:text-[#F5F2EB]">{n.title}</p>
                      <p className="text-[11px] text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-0.5">{n.body}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75 hover:bg-[#EAE5DC]/70 dark:hover:bg-[#F5F2EB]/8 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#E5A93C]" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E86A50] text-[#FFFFFF] text-xs font-medium hover:bg-[#d85c43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{cartCount}</span>
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="xl:hidden p-2 rounded-lg text-[#1A1A1D] dark:text-[#F5F2EB] hover:bg-[#EAE5DC]/70 dark:hover:bg-[#F5F2EB]/8 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Global Search Strip */}
      {searchOpen && (
        <div className="border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 bg-[#FFFFFF] dark:bg-[#1C1C20] px-4 lg:px-8 py-3">
          <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex items-center gap-2">
            <Search className="w-4 h-4 text-[#1A1A1D]/50 dark:text-[#F5F2EB]/50 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, restaurants, or cuisines (e.g. Masala Dosa)..."
              className="flex-1 bg-transparent text-sm outline-none text-[#1A1A1D] dark:text-[#F5F2EB] placeholder:text-[#1A1A1D]/45 dark:placeholder:text-[#F5F2EB]/45"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-1.5 text-[#1A1A1D]/50 dark:text-[#F5F2EB]/50 hover:text-[#1A1A1D] dark:hover:text-[#F5F2EB] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Responsive Mobile/Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 bg-[#FFFFFF] dark:bg-[#1C1C20] px-4 py-4 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRIMARY_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  navigate(link.id);
                  setMobileOpen(false);
                }}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  page === link.id
                    ? 'bg-[#E86A50]/12 text-[#E86A50]'
                    : 'text-[#1A1A1D] dark:text-[#F5F2EB] hover:bg-[#FAF7F2] dark:hover:bg-[#121214]'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10">
            <p className="text-xs text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 mb-2">Workspace Role</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRole(opt.id);
                    setMobileOpen(false);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    role === opt.id
                      ? 'border-[#E86A50] text-[#E86A50] bg-[#E86A50]/8'
                      : 'border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-[#1A1A1D] dark:text-[#F5F2EB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
