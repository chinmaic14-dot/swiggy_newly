import React from 'react';
import { CheckCircle2, Clock, MessageSquare, Star, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OrderStatus } from '../types';

const TRACK_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export const OrdersPage: React.FC = () => {
  const {
    orders,
    deliveryPartners,
    updateOrderStatus,
    openRatingModal,
    navigate,
  } = useApp();

  const getStepIndex = (status: OrderStatus) => {
    if (status === 'placed') return 0;
    const idx = TRACK_STEPS.findIndex((s) => s.key === status);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-10 space-y-8 pb-20">
      <div>
        <p className="text-xs font-medium text-[#E86A50] mb-1">Trackvora Order Lifecycle</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">My Orders</h1>
        <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
          Mark any active order as delivered to immediately unlock FoodLens Rating and Trackvora Return Connect.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/15">
          <p className="font-display text-lg">No orders yet</p>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="mt-3 px-4 py-2 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
          >
            Browse Dishes
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const partner = deliveryPartners.find((p) => p.id === order.deliveryPartnerId);
            const activeIdx = getStepIndex(order.status);
            const isDelivered = order.status === 'delivered';

            return (
              <article
                key={order.id}
                className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 tabular-nums">
                      <span className="font-mono font-semibold text-[#1A1A1D] dark:text-[#F5F2EB]">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{order.paymentMethod}</span>
                      {order.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Demo Data</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-semibold mt-0.5">{order.restaurantName}</h2>
                    <p className="text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-0.5">
                      {order.items.map((i) => `${i.quantity}× ${i.dishName}`).join(', ')}
                    </p>
                  </div>

                  <div className="text-left sm:text-right tabular-nums">
                    <p className="font-mono text-lg font-semibold">₹{order.total}</p>
                    <p
                      className={`text-xs font-medium inline-flex items-center gap-1 ${
                        isDelivered ? 'text-[#4FB286]' : 'text-[#E5A93C]'
                      }`}
                    >
                      {isDelivered ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {isDelivered ? 'Delivered' : order.status.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>

                {/* Live Tracking Timeline */}
                <div className="grid grid-cols-4 gap-2">
                  {TRACK_STEPS.map((st, idx) => {
                    const done = idx <= activeIdx;
                    return (
                      <div key={st.key} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            done ? (isDelivered ? 'bg-[#4FB286]' : 'bg-[#E86A50]') : 'bg-[#EAE5DC] dark:bg-[#F5F2EB]/12'
                          }`}
                        />
                        <p
                          className={`text-[11px] font-medium ${
                            done ? 'text-[#1A1A1D] dark:text-[#F5F2EB]' : 'text-[#1A1A1D]/40 dark:text-[#F5F2EB]/40'
                          }`}
                        >
                          {st.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Assigned Original Delivery Partner + Actions */}
                <div className="pt-4 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-xs text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70">
                    <Truck className="w-4 h-4 text-[#E86A50] shrink-0" />
                    <span>
                      Assigned partner: <strong>{partner?.name || 'Partner'}</strong> ({partner?.maskedId})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isDelivered && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'delivered')}
                        className="px-4 py-2 rounded-lg bg-[#4FB286] hover:bg-[#419972] text-[#121214] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Mark as Delivered
                      </button>
                    )}

                    {isDelivered && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            openRatingModal({
                              dishId: order.items[0].dishId,
                              restaurantId: order.restaurantId,
                              orderId: order.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5A93C] text-[#E5A93C] hover:bg-[#E5A93C]/10 text-xs font-medium cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          {order.hasBeenRated ? 'Add Another Rating' : 'Rate Food (FoodLens)'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate('return-connect', { ticketId: order.returnConnectId })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] hover:bg-[#E86A50] dark:hover:bg-[#E86A50] dark:hover:text-white text-xs font-medium transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Open Return Connect
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
