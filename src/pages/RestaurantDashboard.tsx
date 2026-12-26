import React, { useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FOOD_IMAGES } from '../data/images';
import { CuisineCategory } from '../types';

export const RestaurantDashboard: React.FC = () => {
  const {
    restaurants,
    dishes,
    orders,
    reviews,
    toggleDishAvailability,
    updateDishPrice,
    addNewDish,
    updateOrderStatus,
  } = useApp();

  const [managedRestId, setManagedRestId] = useState(restaurants[0]?.id || '');
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('220');
  const [dishDesc, setDishDesc] = useState('');
  const [isVeg, setIsVeg] = useState(true);

  const rest = restaurants.find((r) => r.id === managedRestId) || restaurants[0];
  const restDishes = dishes.filter((d) => d.restaurantId === rest.id);
  const restOrders = orders.filter((o) => o.restaurantId === rest.id);
  const restReviews = reviews.filter((r) => r.restaurantId === rest.id);

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    addNewDish({
      restaurantId: rest.id,
      name: dishName.trim(),
      canonicalKey: dishName.trim().toLowerCase().replace(/\s+/g, '-'),
      cuisine: rest.cuisine as CuisineCategory,
      description: dishDesc.trim() || 'Freshly prepared kitchen special.',
      price: Number(dishPrice) || 199,
      isVeg,
      isAvailable: true,
      image: rest.coverImage || FOOD_IMAGES.heroSpread,
      tags: ['Kitchen Special'],
      prepMinutes: 15,
    });
    setDishName('');
    setDishDesc('');
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E5A93C] mb-1">Restaurant Partner Workspace</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">{rest.name}</h1>
          <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
            Manage menu availability, pricing, incoming orders, and customer ratings.
          </p>
        </div>

        <select
          value={managedRestId}
          onChange={(e) => setManagedRestId(e.target.value)}
          className="px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/14 text-xs font-medium"
        >
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              Switch Kitchen: {r.name}
            </option>
          ))}
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Orders Today (Demo)</p>
          <p className="font-mono text-2xl font-semibold mt-1">{rest.activity.ordersToday}</p>
        </div>
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Repeat Order %</p>
          <p className="font-mono text-2xl font-semibold mt-1 text-[#4FB286]">{rest.activity.repeatOrderPct}%</p>
        </div>
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Food Score</p>
          <p className="font-mono text-2xl font-semibold mt-1 text-[#E5A93C]">{rest.rating.toFixed(1)}</p>
        </div>
        <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <p className="text-xs opacity-60">Active Menu Items</p>
          <p className="font-mono text-2xl font-semibold mt-1">{restDishes.filter((d) => d.isAvailable).length}</p>
        </div>
      </div>

      {/* Incoming Orders */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Incoming Orders ({restOrders.length})</h2>
        {restOrders.length === 0 ? (
          <p className="text-sm opacity-60 p-6 rounded-xl border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/15">
            No live orders for {rest.name} yet. Place a test order from the storefront to see it here.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {restOrders.map((o) => (
              <div
                key={o.id}
                className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-mono font-semibold">{o.orderNumber}</span>
                  <span className="capitalize text-[#E5A93C] font-medium">{o.status.replace(/_/g, ' ')}</span>
                </div>
                <p className="text-sm font-medium">{o.items.map((i) => `${i.quantity}× ${i.dishName}`).join(', ')}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {o.status !== 'preparing' && o.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, 'preparing')}
                      className="px-3 py-1.5 rounded-lg bg-[#E5A93C] text-[#121214] text-xs font-semibold cursor-pointer"
                    >
                      Prepare
                    </button>
                  )}
                  {o.status !== 'out_for_delivery' && o.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, 'out_for_delivery')}
                      className="px-3 py-1.5 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
                    >
                      Dispatch
                    </button>
                  )}
                  {o.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, 'delivered')}
                      className="px-3 py-1.5 rounded-lg bg-[#4FB286] text-[#121214] text-xs font-semibold cursor-pointer"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Menu Management */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Menu Management</h2>
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 overflow-hidden">
          <div className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8">
            {restDishes.map((d) => (
              <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{d.name}</p>
                  <p className="text-xs opacity-60">{d.isVeg ? 'Veg' : 'Non-Veg'} · {d.activity.ordersToday} today</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-xs">
                    <span>₹</span>
                    <input
                      type="number"
                      min={1}
                      value={d.price}
                      onChange={(e) => updateDishPrice(d.id, Number(e.target.value))}
                      className="w-20 px-2 py-1 rounded-md bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 font-mono tabular-nums"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDishAvailability(d.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      d.isAvailable
                        ? 'bg-[#4FB286]/15 text-[#4FB286]'
                        : 'bg-[#E86A50]/15 text-[#E86A50]'
                    }`}
                  >
                    {d.isAvailable ? 'Available' : 'Paused'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddDish} className="p-4 bg-[#FAF7F2] dark:bg-[#121214] border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 grid sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              required
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="New dish name"
              className="sm:col-span-3 px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs"
            />
            <input
              type="text"
              value={dishDesc}
              onChange={(e) => setDishDesc(e.target.value)}
              placeholder="Short description"
              className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs"
            />
            <input
              type="number"
              value={dishPrice}
              onChange={(e) => setDishPrice(e.target.value)}
              placeholder="Price"
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs font-mono"
            />
            <label className="sm:col-span-1 flex items-center justify-center gap-1 text-xs cursor-pointer">
              <input type="checkbox" checked={isVeg} onChange={(e) => setIsVeg(e.target.checked)} className="accent-[#4FB286]" />
              Veg
            </label>
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Dish
            </button>
          </form>
        </div>
      </section>

      {/* Reviews */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold">Recent FoodLens Feedback ({restReviews.length})</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {restReviews.slice(0, 4).map((r) => (
            <div key={r.id} className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold">{r.authorName}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[#E5A93C]">
                  <Star className="w-3 h-3 fill-current" /> {r.overallFoodScore.toFixed(1)}
                </span>
              </div>
              <p className="text-xs opacity-80">{r.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
