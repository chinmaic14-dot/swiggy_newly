import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ReturnConnectCategory, ReturnConnectStatus } from '../types';
import { ReturnConnectCall } from '../components/ReturnConnectCall';

const CATEGORIES: ReturnConnectCategory[] = [
  'Lost keys / personal belongings',
  'Forgotten item',
  'Missing package',
  'Delivery clarification',
  'Other',
];

const PIPELINE_STEPS: ReturnConnectStatus[] = [
  'Submitted',
  'Partner Notified',
  'Awaiting Response',
  'Accepted',
  'Communication Active',
  'Resolved',
];

export const ReturnConnectPage: React.FC = () => {
  const {
    returnTickets,
    selectedTicketId,
    orders,
    deliveryPartners,
    createReturnTicket,
    sendReturnMessage,
    updateReturnStatus,
    logReturnCall,
    reportReturnAbuse,
    profile,
    navigate,
  } = useApp();

  const [activeId, setActiveId] = useState(selectedTicketId || returnTickets[0]?.id || '');
  const [viewAs, setViewAs] = useState<'customer' | 'delivery'>('customer');
  const [msgText, setMsgText] = useState('');
  const [msgImage, setMsgImage] = useState<string | undefined>(undefined);
  const [showNewForm, setShowNewForm] = useState(false);

  // New ticket form
  const completedOrders = orders.filter((o) => o.status === 'delivered');
  const [newOrderId, setNewOrderId] = useState(completedOrders[0]?.id || '');
  const [newCategory, setNewCategory] = useState<ReturnConnectCategory>(CATEGORIES[0]);
  const [newDesc, setNewDesc] = useState('');
  const [newPhoto, setNewPhoto] = useState<string | undefined>(undefined);

  // Call overlay
  const [activeCall, setActiveCall] = useState<'voice' | 'video' | null>(null);

  const ticket = returnTickets.find((t) => t.id === activeId) || returnTickets[0] || null;
  const partner = ticket ? deliveryPartners.find((p) => p.id === ticket.deliveryPartnerId) : null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (v?: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderId || !newDesc.trim()) return;
    const created = createReturnTicket({
      orderId: newOrderId,
      category: newCategory,
      description: newDesc,
      photoUrl: newPhoto,
    });
    if (created) {
      setActiveId(created.id);
      setNewDesc('');
      setNewPhoto(undefined);
      setShowNewForm(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || (!msgText.trim() && !msgImage)) return;
    sendReturnMessage(ticket.id, viewAs, msgText, msgImage);
    setMsgText('');
    setMsgImage(undefined);
  };

  const pipelineIndex = ticket ? PIPELINE_STEPS.indexOf(ticket.status) : -1;
  const hoursRemaining = ticket
    ? Math.max(0, Math.round((new Date(ticket.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)))
    : 24;

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E86A50] mb-1">Trackvora Return Connect</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Your delivery may be complete. Your connection doesn't have to be.
          </h1>
          <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
            Automatically tied to each order's original delivery partner with zero personal phone number exposure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Built-in Partner View Toggle for instant end-to-end testing */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
            <button
              type="button"
              onClick={() => setViewAs('customer')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewAs === 'customer'
                  ? 'bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214]'
                  : 'text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65'
              }`}
            >
              Customer View
            </button>
            <button
              type="button"
              onClick={() => setViewAs('delivery')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewAs === 'delivery'
                  ? 'bg-[#E5A93C] text-[#121214]'
                  : 'text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65'
              }`}
            >
              Partner View
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowNewForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Request
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Ticket List */}
        <aside className="lg:col-span-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Requests ({returnTickets.length})</h2>
            <span className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">24h window</span>
          </div>
          <div className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8 max-h-[600px] overflow-y-auto">
            {returnTickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveId(t.id)}
                className={`w-full text-left p-4 space-y-1.5 transition-colors cursor-pointer ${
                  ticket?.id === t.id
                    ? 'bg-[#E86A50]/[0.08]'
                    : 'hover:bg-[#FAF7F2] dark:hover:bg-[#121214]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold">{t.orderNumber}</span>
                  <span
                    className={`font-medium ${
                      t.status === 'Resolved'
                        ? 'text-[#4FB286]'
                        : t.status === 'Escalated' || t.status === 'Declined'
                        ? 'text-[#E86A50]'
                        : 'text-[#E5A93C]'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="text-xs font-medium truncate">{t.category}</p>
                <p className="text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 truncate">
                  Partner: {t.deliveryPartnerName} · {t.restaurantName}
                </p>
              </button>
            ))}
          </div>
        </aside>

        {/* Active Ticket Hub */}
        <section className="lg:col-span-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 overflow-hidden flex flex-col">
          {!ticket ? (
            <div className="p-16 text-center space-y-2">
              <p className="font-display text-lg">No Return Connect tickets yet</p>
              <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                Open a ticket from any delivered order to securely reach your original delivery partner.
              </p>
            </div>
          ) : (
            <>
              {/* Ticket Header */}
              <div className="p-5 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                      <span className="font-mono font-semibold text-[#1A1A1D] dark:text-[#F5F2EB]">
                        {ticket.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ticket.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {hoursRemaining}h left
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold mt-1">
                      Original Partner: {ticket.deliveryPartnerName}
                    </h2>
                    <p className="text-xs text-[#4FB286] inline-flex items-center gap-1 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Privacy-safe ({partner?.maskedId || 'Masked ID'}) — personal mobile numbers hidden
                    </p>
                  </div>

                  {/* Voice & Video Call Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveCall('voice')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/16 text-xs font-medium hover:border-[#4FB286] hover:text-[#4FB286] transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" /> Voice Call
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCall('video')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" /> Video Call
                    </button>
                  </div>
                </div>

                {/* Status Pipeline */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-1">
                  {PIPELINE_STEPS.map((st, idx) => {
                    const done = pipelineIndex >= idx;
                    return (
                      <div key={st} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full ${
                            done
                              ? ticket.status === 'Resolved'
                                ? 'bg-[#4FB286]'
                                : 'bg-[#E5A93C]'
                              : 'bg-[#EAE5DC] dark:bg-[#F5F2EB]/12'
                          }`}
                        />
                        <p className={`text-[10px] truncate ${done ? 'font-semibold' : 'opacity-45'}`}>
                          {st}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Partner Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/8 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {viewAs === 'delivery' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateReturnStatus(ticket.id, 'Accepted', `${ticket.deliveryPartnerName} accepted the Return Connect request.`)
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#4FB286] text-[#121214] font-semibold cursor-pointer"
                        >
                          Accept Request
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateReturnStatus(ticket.id, 'Declined', `${ticket.deliveryPartnerName} declined — please escalate to Support if urgent.`)
                          }
                          className="px-3 py-1.5 rounded-lg border border-[#E86A50] text-[#E86A50] font-medium cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => updateReturnStatus(ticket.id, 'Resolved', 'Marked resolved by delivery partner.')}
                          className="px-3 py-1.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 font-medium cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateReturnStatus(ticket.id, 'Resolved', 'Marked resolved by customer.')}
                        className="inline-flex items-center gap-1 text-[#4FB286] font-medium hover:underline cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateReturnStatus(ticket.id, 'Escalated', 'Customer requested TRUFFISTA Support mediation.')
                      }
                      className="text-[#E5A93C] hover:underline cursor-pointer"
                    >
                      Escalate to Support
                    </button>
                    <button
                      type="button"
                      onClick={() => reportReturnAbuse(ticket.id)}
                      className="inline-flex items-center gap-1 text-[#E86A50] hover:underline cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Report Abuse
                    </button>
                  </div>
                </div>
              </div>

              {/* Messages Thread */}
              <div className="p-5 space-y-3 bg-[#FAF7F2]/60 dark:bg-[#121214]/50 max-h-[360px] overflow-y-auto">
                {ticket.messages.map((m) => {
                  if (m.senderRole === 'system') {
                    return (
                      <div key={m.id} className="text-center">
                        <span className="inline-block text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 px-3 py-1 rounded-lg bg-[#EAE5DC]/60 dark:bg-[#1C1C20]">
                          {m.text}
                        </span>
                      </div>
                    );
                  }
                  const mine = m.senderRole === viewAs;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm space-y-2 ${
                          mine
                            ? 'bg-[#E86A50] text-white'
                            : 'bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-[#1A1A1D] dark:text-[#F5F2EB]'
                        }`}
                      >
                        <p className={`text-[10px] font-semibold ${mine ? 'text-white/80' : 'opacity-60'}`}>
                          {m.senderName}
                        </p>
                        {m.imageUrl && (
                          <img
                            src={m.imageUrl}
                            alt="Shared attachment"
                            className="rounded-lg max-h-40 object-cover"
                          />
                        )}
                        {m.text && <p className="leading-relaxed">{m.text}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <form onSubmit={handleSend} className="p-4 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-2">
                {msgImage && (
                  <div className="flex items-center gap-2 text-xs">
                    <img src={msgImage} alt="Preview" className="w-12 h-12 rounded-lg object-cover" />
                    <button
                      type="button"
                      onClick={() => setMsgImage(undefined)}
                      className="text-[#E86A50] underline cursor-pointer"
                    >
                      Remove photo
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="p-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 hover:border-[#E86A50] cursor-pointer">
                    <ImageIcon className="w-4 h-4 opacity-70" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload(e, setMsgImage)}
                    />
                  </label>
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={`Message as ${viewAs === 'customer' ? 'Customer' : ticket.deliveryPartnerName}...`}
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-sm outline-none focus:border-[#E86A50]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] hover:bg-[#E86A50] dark:hover:bg-[#E86A50] dark:hover:text-white text-xs font-medium cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {/* New Return Connect Modal */}
      {showNewForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setShowNewForm(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[#FAF7F2] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Open Return Connect</h2>
              <button type="button" onClick={() => setShowNewForm(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {completedOrders.length === 0 ? (
              <p className="text-sm text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70">
                Mark an order as delivered in My Orders first to open a Return Connect request.
              </p>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Completed Order</span>
                  <select
                    value={newOrderId}
                    onChange={(e) => setNewOrderId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs"
                  >
                    {completedOrders.map((o) => {
                      const p = deliveryPartners.find((x) => x.id === o.deliveryPartnerId);
                      return (
                        <option key={o.id} value={o.id}>
                          {o.orderNumber} · {o.restaurantName} (Partner: {p?.name})
                        </option>
                      );
                    })}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Issue Category</span>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ReturnConnectCategory)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Description</span>
                  <textarea
                    required
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Describe what happened or what item you need to recover..."
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs outline-none focus:border-[#E86A50]"
                  />
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-[#E86A50]">
                  <ImageIcon className="w-4 h-4" />
                  {newPhoto ? 'Photo attached (click to change)' : 'Attach optional photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e, setNewPhoto)}
                  />
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewForm(false)}
                    className="px-4 py-2 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
                  >
                    Notify Original Partner
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Voice / Video Call Modal */}
      {activeCall && ticket && (
        <ReturnConnectCall
          roomId={ticket.id}
          peerName={viewAs === 'customer' ? ticket.deliveryPartnerName : profile.name}
          callType={activeCall}
          userName={viewAs === 'customer' ? profile.name : ticket.deliveryPartnerName}
          onEnd={(dur, mode) => {
            logReturnCall(ticket.id, activeCall, dur, mode);
            setActiveCall(null);
          }}
          onOpenSettings={() => navigate('profile')}
        />
      )}
    </div>
  );
};
