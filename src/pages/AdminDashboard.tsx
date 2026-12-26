import React from 'react';
import { Check, EyeOff, ShieldAlert, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AdminDashboard: React.FC = () => {
  const {
    orders,
    restaurants,
    reviews,
    deliveryPartners,
    returnTickets,
    promo,
    updatePromo,
    moderateReview,
    navigate,
  } = useApp();

  const grossRevenue = orders.reduce((s, o) => s + o.total, 0);
  const flaggedReviews = reviews.filter((r) => r.moderationStatus === 'flagged');

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-10 pb-20">
      <div>
        <p className="text-xs font-medium text-[#E5A93C] mb-1">Admin Workspace</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">Platform Operations</h1>
        <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
          Monitor orders, kitchen performance, FoodLens moderation queue, Return Connect escalations, and TRUFF30 promo controls.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Total Orders</p>
          <p className="font-mono text-2xl font-semibold mt-1">{orders.length}</p>
        </div>
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Gross Order Value</p>
          <p className="font-mono text-2xl font-semibold mt-1 text-[#4FB286]">₹{grossRevenue}</p>
        </div>
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Flagged Reviews</p>
          <p className="font-mono text-2xl font-semibold mt-1 text-[#E86A50]">{flaggedReviews.length}</p>
        </div>
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Return Connect Tickets</p>
          <p className="font-mono text-2xl font-semibold mt-1 text-[#E5A93C]">{returnTickets.length}</p>
        </div>
      </div>

      {/* TRUFF30 Promo Campaign Control */}
      <section className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#E86A50]" />
            <h2 className="font-display text-xl font-semibold">Promo Campaign: {promo.code}</h2>
          </div>
          <p className="text-xs opacity-70">
            {promo.discountPct}% off orders above ₹{promo.minOrder} · Max discount ₹{promo.maxDiscount}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => updatePromo({ active: !promo.active })}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              promo.active
                ? 'bg-[#4FB286] text-[#121214]'
                : 'bg-[#E86A50] text-white'
            }`}
          >
            {promo.active ? 'Campaign Active (Click to Pause)' : 'Campaign Paused (Click to Enable)'}
          </button>
        </div>
      </section>

      {/* Moderation Queue */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#E86A50]" />
          Review &amp; Media Moderation Queue ({flaggedReviews.length})
        </h2>
        {flaggedReviews.length === 0 ? (
          <p className="text-sm opacity-60 p-6 rounded-xl border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/15">
            Queue is clear — no flagged FoodLens reviews awaiting moderation.
          </p>
        ) : (
          <div className="space-y-3">
            {flaggedReviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#E86A50]/35 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#E86A50]">
                    Flagged · {rev.reportReason || 'Community report'}
                  </p>
                  <p className="text-sm font-medium">{rev.authorName} — "{rev.text}"</p>
                  <p className="text-xs opacity-60">Food score {rev.overallFoodScore.toFixed(1)}/5</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => moderateReview(rev.id, 'approved')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4FB286] text-[#121214] text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => moderateReview(rev.id, 'hidden')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E86A50] text-[#E86A50] text-xs font-medium cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Hide
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Restaurant Performance + Delivery Partners */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10">
            <h2 className="text-sm font-semibold">Restaurant Performance (Demo Data)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 opacity-60">
                  <th className="py-2.5 px-4">Kitchen</th>
                  <th className="py-2.5 px-4">Today</th>
                  <th className="py-2.5 px-4">Repeat</th>
                  <th className="py-2.5 px-4">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8">
                {restaurants.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-medium">{r.name}</td>
                    <td className="py-2.5 px-4 font-mono">{r.activity.ordersToday}</td>
                    <td className="py-2.5 px-4 font-mono">{r.activity.repeatOrderPct}%</td>
                    <td className="py-2.5 px-4 font-mono text-[#E5A93C]">{r.rating.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Delivery Partners &amp; Return Connect</h2>
            <button
              type="button"
              onClick={() => navigate('return-connect')}
              className="text-xs text-[#E86A50] hover:underline cursor-pointer"
            >
              Monitor Tickets
            </button>
          </div>
          <div className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8 text-xs">
            {deliveryPartners.map((p) => (
              <div key={p.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="opacity-60">
                    {p.maskedId} · {p.completedDeliveries} deliveries
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-mono font-semibold text-[#4FB286]">{p.onTimeRate}% on-time</p>
                  <p className="opacity-60">{p.isOnline ? 'Online' : 'Offline'}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
