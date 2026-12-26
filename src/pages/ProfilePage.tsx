import React, { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getEffectivePexelsKey } from '../services/pexelsService';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    updateProfile,
    addresses,
    addAddress,
    removeAddress,
    setDefaultAddress,
    favourites,
    dishes,
    orders,
    reviews,
    returnTickets,
    apiKeys,
    updateApiKeys,
    theme,
    toggleTheme,
    resetDemoData,
    navigate,
  } = useApp();

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [newLabel, setNewLabel] = useState('');
  const [newLine, setNewLine] = useState('');
  const [newLandmark, setNewLandmark] = useState('');

  const [pexelsInput, setPexelsInput] = useState(apiKeys.pexelsApiKey);
  const [zegoAppIdInput, setZegoAppIdInput] = useState(apiKeys.zegoAppId);
  const [zegoSecretInput, setZegoSecretInput] = useState(apiKeys.zegoServerSecret);

  const pexelsConnected = Boolean(getEffectivePexelsKey(apiKeys.pexelsApiKey));
  const zegoConnected = Boolean(
    (apiKeys.zegoAppId.trim() || import.meta.env.VITE_ZEGOCLOUD_APP_ID) &&
      (apiKeys.zegoServerSecret.trim() || import.meta.env.VITE_ZEGOCLOUD_SERVER_SECRET)
  );

  const favDishes = dishes.filter((d) => favourites.includes(d.id));
  const myReviews = reviews.filter((r) => !r.isDemo);

  const handleAddAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newLine.trim()) return;
    addAddress(newLabel.trim(), newLine.trim(), newLandmark.trim());
    setNewLabel('');
    setNewLine('');
    setNewLandmark('');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-10 space-y-10 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E86A50] mb-1">Account &amp; Settings</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Profile &amp; Preferences</h1>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium hover:border-[#E86A50] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Orders</p>
          <p className="font-mono text-2xl font-semibold mt-1">{orders.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Favourites</p>
          <p className="font-mono text-2xl font-semibold mt-1">{favDishes.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Your Reviews</p>
          <p className="font-mono text-2xl font-semibold mt-1">{myReviews.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Return Connect</p>
          <p className="font-mono text-2xl font-semibold mt-1">{returnTickets.length}</p>
        </div>
      </div>

      {/* API Integrations Card (Optional) */}
      <section className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="font-display text-xl font-semibold">API Integrations (Optional)</h2>
            </div>
            <p className="text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
              TRUFFISTA works out of the box using live GPS/Leaflet and built-in media fallbacks. Add optional keys in browser storage for Pexels video search and two-device ZegoCloud calling.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Pexels */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Pexels Video API</span>
              <span className={pexelsConnected ? 'text-[#4FB286] font-medium' : 'text-[#E5A93C] font-medium'}>
                {pexelsConnected ? 'Connected' : 'Demo Fallback'}
              </span>
            </div>
            <input
              type="password"
              value={pexelsInput}
              onChange={(e) => setPexelsInput(e.target.value)}
              placeholder="Paste Pexels API key (optional)"
              className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs outline-none focus:border-[#E86A50]"
            />
          </div>

          {/* ZegoCloud */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">ZegoCloud Voice &amp; Video</span>
              <span className={zegoConnected ? 'text-[#4FB286] font-medium' : 'text-[#E5A93C] font-medium'}>
                {zegoConnected ? 'Connected' : 'Demo Fallback'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={zegoAppIdInput}
                onChange={(e) => setZegoAppIdInput(e.target.value)}
                placeholder="App ID"
                className="px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs outline-none focus:border-[#E86A50]"
              />
              <input
                type="password"
                value={zegoSecretInput}
                onChange={(e) => setZegoSecretInput(e.target.value)}
                placeholder="Server Secret"
                className="px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs outline-none focus:border-[#E86A50]"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            updateApiKeys({
              pexelsApiKey: pexelsInput.trim(),
              zegoAppId: zegoAppIdInput.trim(),
              zegoServerSecret: zegoSecretInput.trim(),
            })
          }
          className="px-5 py-2.5 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-xs font-medium cursor-pointer"
        >
          Save Integration Keys
        </button>
      </section>

      {/* Personal Info & Theme */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
          <h2 className="font-display text-xl font-semibold">Personal Details</h2>
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs opacity-65">Full Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs opacity-65">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => updateProfile({ name: name.trim() || profile.name, email: email.trim() || profile.email })}
              className="px-4 py-2 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] text-xs font-medium cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
          <h2 className="font-display text-xl font-semibold">Display &amp; Preferences</h2>
          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between py-2 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 cursor-pointer">
              <span>Appearance Mode ({theme === 'dark' ? 'Dark' : 'Light'})</span>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3 py-1 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium cursor-pointer"
              >
                Toggle Theme
              </button>
            </label>
            <label className="flex items-center justify-between py-2 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 cursor-pointer">
              <span>Auto-detect live GPS on load</span>
              <input
                type="checkbox"
                checked={profile.autoDetectGps}
                onChange={(e) => updateProfile({ autoDetectGps: e.target.checked })}
                className="accent-[#E86A50] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between py-2 cursor-pointer">
              <span>Return Connect alerts</span>
              <input
                type="checkbox"
                checked={profile.notifyReturnConnect}
                onChange={(e) => updateProfile({ notifyReturnConnect: e.target.checked })}
                className="accent-[#E86A50] w-4 h-4"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Saved Addresses */}
      <section className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-5">
        <h2 className="font-display text-xl font-semibold">Saved Addresses</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <div
              key={a.id}
              className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#E86A50]" />
                  {a.label}
                  {a.isDefault && <span className="text-[#4FB286] font-normal">· Default</span>}
                </p>
                <p className="text-xs opacity-75 mt-1">{a.line}</p>
                {a.landmark && <p className="text-[11px] opacity-55 mt-0.5">{a.landmark}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!a.isDefault && (
                  <button
                    type="button"
                    onClick={() => setDefaultAddress(a.id)}
                    className="text-[11px] text-[#4FB286] hover:underline cursor-pointer"
                  >
                    Set default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeAddress(a.id)}
                  className="p-1 opacity-55 hover:opacity-100 hover:text-[#E86A50] cursor-pointer"
                  aria-label="Delete address"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAddr} className="grid sm:grid-cols-4 gap-2.5 pt-2">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Label (e.g. Parents)"
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs"
          />
          <input
            type="text"
            value={newLine}
            onChange={(e) => setNewLine(e.target.value)}
            placeholder="Full street address"
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Address
          </button>
        </form>
      </section>

      {/* Favourites */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Saved Favourites ({favDishes.length})</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favDishes.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => navigate('dish-detail', { dishId: d.id, restaurantId: d.restaurantId })}
              className="text-left p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 hover:border-[#E86A50] transition-colors flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold">{d.name}</p>
                <p className="text-xs opacity-60">{d.cuisine} · ₹{d.price}</p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#4FB286] shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
