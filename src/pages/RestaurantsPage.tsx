import React, { useMemo, useState } from 'react';
import { Clock, MapPin, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CUISINE_CATEGORIES } from '../data/seedData';
import { CuisineCategory } from '../types';
import { FoodImage } from '../components/FoodImage';
import { Sparkline } from '../components/Sparkline';
import { formatDistance } from '../services/locationService';

export const RestaurantsPage: React.FC = () => {
  const { restaurants, location, getRestaurantDistanceKm, navigate } = useApp();
  const [cuisine, setCuisine] = useState<CuisineCategory | 'All'>('All');

  const list = useMemo(() => {
    return restaurants
      .filter((r) => cuisine === 'All' || r.cuisine === cuisine || r.secondaryCuisines.includes(cuisine))
      .sort((a, b) => getRestaurantDistanceKm(a) - getRestaurantDistanceKm(b));
  }, [restaurants, cuisine, getRestaurantDistanceKm]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Neighborhood Restaurants</h1>
          <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
            Sorted by live Haversine distance from {location.locality} · Activity stats are Demo Data
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('craveiq')}
          className="px-4 py-2 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium hover:border-[#E86A50] transition-colors cursor-pointer"
        >
          View All on CraveIQ Map
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['All', ...CUISINE_CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCuisine(c)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              cuisine === c
                ? 'bg-[#1A1A1D] text-[#FAF7F2] border-[#1A1A1D] dark:bg-[#F5F2EB] dark:text-[#121214] dark:border-[#F5F2EB]'
                : 'bg-[#FFFFFF] dark:bg-[#1C1C20] border-[#EAE5DC] dark:border-[#F5F2EB]/12'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.map((rest) => {
          const dist = getRestaurantDistanceKm(rest);
          return (
            <article
              key={rest.id}
              onClick={() => navigate('restaurant-detail', { restaurantId: rest.id })}
              className="group cursor-pointer rounded-xl overflow-hidden bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 hover:border-[#E86A50]/60 transition-colors flex flex-col"
            >
              <FoodImage src={rest.coverImage} alt={rest.name} aspectClass="aspect-[16/10]" />
              <div className="p-5 flex flex-col flex-1 gap-3">
                <div className="flex items-center justify-between text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                  <span>
                    {rest.cuisine} · {rest.priceTier}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#1A1A1D] dark:text-[#F5F2EB] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#E5A93C] text-[#E5A93C]" />
                    {rest.rating.toFixed(1)} ({rest.reviewCount})
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-xl font-semibold group-hover:text-[#E86A50] transition-colors">
                    {rest.name}
                  </h2>
                  <p className="text-xs text-[#1A1A1D]/68 dark:text-[#F5F2EB]/68 mt-1 line-clamp-2">
                    {rest.tagline}
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <MapPin className="w-3.5 h-3.5 text-[#E86A50]" />
                    {formatDistance(dist)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {rest.deliveryMinutes}
                  </span>
                </div>

                <div className="mt-auto pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">
                      Today · {rest.activity.repeatOrderPct}% repeat
                    </p>
                    <p className="font-mono text-sm font-semibold tabular-nums">
                      {rest.activity.ordersToday} orders
                    </p>
                  </div>
                  <Sparkline data={rest.activity.dailyTrend7d} width={96} height={30} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
