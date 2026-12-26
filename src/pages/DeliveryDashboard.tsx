import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, Phone, Truck, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ReturnConnectCall } from '../components/ReturnConnectCall';

export const DeliveryDashboard: React.FC = () => {
  const {
    deliveryPartners,
    orders,
    returnTickets,
    updateOrderStatus,
    updateReturnStatus,
    logReturnCall,
    navigate,
  } = useApp();

  const [partnerId, setPartnerId] = useState(deliveryPartners[0]?.id || '');
  const [activeCall, setActiveCall] = useState<{ ticketId: string; type: 'voice' | 'video' } | null>(null);

  const partner = deliveryPartners.find((p) => p.id === partnerId) || deliveryPartners[0];
  const myOrders = orders.filter((o) => o.deliveryPartnerId === partner.id);
  const myTickets = returnTickets.filter((t) => t.deliveryPartnerId === partner.id);

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#4FB286] mb-1">Delivery Partner Workspace</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">{partner.name}</h1>
          <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
            {partner.maskedId} · {partner.vehicle} · {partner.onTimeRate}% on-time rate
          </p>
        </div>

        <select
          value={partnerId}
          onChange={(e) => setPartnerId(e.target.value)}
          className="px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-xs font-medium"
        >
          {deliveryPartners.map((p) => (
            <option key={p.id} value={p.id}>
              Switch Partner: {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Assigned Orders */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Assigned Deliveries ({myOrders.length})</h2>
        {myOrders.length === 0 ? (
          <p className="text-sm opacity-60 p-6 rounded-xl border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/15">
            No orders currently assigned to {partner.name}.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {myOrders.map((o) => (
              <div
                key={o.id}
                className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#E86A50]" />
                    {o.orderNumber}
                  </span>
                  <span className="capitalize font-medium text-[#E5A93C]">{o.status.replace(/_/g, ' ')}</span>
                </div>
                <p className="text-sm font-semibold">{o.restaurantName}</p>
                <p className="text-xs opacity-70">{o.address}</p>
                {o.status !== 'delivered' ? (
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(o.id, 'delivered')}
                    className="px-4 py-2 rounded-lg bg-[#4FB286] text-[#121214] text-xs font-semibold cursor-pointer"
                  >
                    Mark Delivered
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-[#4FB286] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Return Connect Notifications */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Return Connect Requests ({myTickets.length})</h2>
        {myTickets.length === 0 ? (
          <p className="text-sm opacity-60 p-6 rounded-xl border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/15">
            No post-delivery Return Connect requests assigned to {partner.name}.
          </p>
        ) : (
          <div className="space-y-4">
            {myTickets.map((t) => (
              <div
                key={t.id}
                className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-semibold">
                      {t.orderNumber} · {t.category}
                    </p>
                    <p className="text-sm mt-1">{t.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#E5A93C]">{t.status}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/8">
                  <button
                    type="button"
                    onClick={() => updateReturnStatus(t.id, 'Accepted', `${partner.name} accepted the request.`)}
                    className="px-3 py-1.5 rounded-lg bg-[#4FB286] text-[#121214] text-xs font-semibold cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => updateReturnStatus(t.id, 'Declined', `${partner.name} declined the request.`)}
                    className="px-3 py-1.5 rounded-lg border border-[#E86A50] text-[#E86A50] text-xs font-medium cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('return-connect', { ticketId: t.id })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Open Thread
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCall({ ticketId: t.id, type: 'voice' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" /> Voice
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCall({ ticketId: t.id, type: 'video' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" /> Video
                  </button>
                  <button
                    type="button"
                    onClick={() => updateReturnStatus(t.id, 'Resolved', `Marked resolved by ${partner.name}.`)}
                    className="ml-auto text-xs text-[#4FB286] font-medium hover:underline cursor-pointer"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {activeCall && (
        <ReturnConnectCall
          roomId={activeCall.ticketId}
          peerName="Customer"
          callType={activeCall.type}
          userName={partner.name}
          onEnd={(dur, mode) => {
            logReturnCall(activeCall.ticketId, activeCall.type, dur, mode);
            setActiveCall(null);
          }}
          onOpenSettings={() => navigate('profile')}
        />
      )}
    </div>
  );
};
