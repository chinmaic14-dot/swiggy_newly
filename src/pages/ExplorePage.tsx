import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CUISINE_CATEGORIES } from '../data/seedData';
import { FoodCard } from '../components/FoodCard';
import { CuisineCategory } from '../types';

export const ExplorePage: React.FC = () => {
  const { dishes, restaurants, searchQuery, setSearchQuery, getRestaurantDistanceKm } = useApp();

  const [cuisine, setCuisine] = useState<CuisineCategory | 'All'>('All');
  const [diet, setDiet] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(600);
  const [sortBy, setSortBy] = useState<'trending' | 'rating' | 'price_low' | 'distance'>('trending');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = dishes.filter((d) => {
      if (cuisine !== 'All' && d.cuisine !== cuisine) return false;
      if (diet === 'veg' && !d.isVeg) return false;
      if (diet === 'nonveg' && d.isVeg) return false;
      if (d.price > maxPrice) return false;
      if (onlyAvailable && !d.isAvailable) return false;
      if (q) {
        const rest = restaurants.find((r) => r.id === d.restaurantId);
        const hay = `${d.name} ${d.cuisine} ${d.description} ${rest?.name || ''} ${d.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'price_low') return a.price - b.price;
      if (sortBy === 'distance') {
        const ra = restaurants.find((r) => r.id === a.restaurantId);
        const rb = restaurants.find((r) => r.id === b.restaurantId);
        return (ra ? getRestaurantDistanceKm(ra) : 99) - (rb ? getRestaurantDistanceKm(rb) : 99);
      }
      return b.activity.ordersToday - a.activity.ordersToday;
    });
  }, [dishes, restaurants, searchQuery, cuisine, diet, maxPrice, sortBy, onlyAvailable, getRestaurantDistanceKm]);

  const clearFilters = () => {
    setSearchQuery('');
    setCuisine('All');
    setDiet('all');
    setMaxPrice(600);
    setSortBy('trending');
    setOnlyAvailable(false);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 space-y-8 pb-20">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">Explore Food</h1>
        <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
          Search across all {dishes.length} neighborhood dishes. Pre-seeded popularity stats are Demo Data; distances use live GPS.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
            <Search className="w-4 h-4 opacity-50 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by dish name, kitchen, or ingredient..."
              className="flex-1 bg-transparent text-sm outline-none"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer">
                <X className="w-4 h-4 opacity-50 hover:opacity-100" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs font-medium outline-none"
            aria-label="Sort dishes"
          >
            <option value="trending">Sort: Trending Today</option>
            <option value="rating">Sort: Highest Food Score</option>
            <option value="price_low">Sort: Price Low to High</option>
            <option value="distance">Sort: Nearest First</option>
          </select>

          <div className="flex items-center gap-1 bg-[#FAF7F2] dark:bg-[#121214] p-1 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
            {([
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Veg' },
              { id: 'nonveg', label: 'Non-Veg' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDiet(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  diet === opt.id
                    ? 'bg-[#FFFFFF] dark:bg-[#1C1C20] text-[#1A1A1D] dark:text-[#F5F2EB] shadow-xs'
                    : 'text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/8">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['All', ...CUISINE_CATEGORIES] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCuisine(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  cuisine === c
                    ? 'bg-[#E86A50] text-white'
                    : 'bg-[#FAF7F2] dark:bg-[#121214] text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 hover:text-[#1A1A1D] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 opacity-60" />
              <span className="font-mono tabular-nums">Max ₹{maxPrice}</span>
              <input
                type="range"
                min={100}
                max={600}
                step={25}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-[#E86A50] w-24"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-[#E86A50]"
              />
              Available only
            </label>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
        <span className="tabular-nums">{filtered.length} dishes found</span>
        {(searchQuery || cuisine !== 'All' || diet !== 'all' || maxPrice < 600 || onlyAvailable) && (
          <button type="button" onClick={clearFilters} className="text-[#E86A50] hover:underline cursor-pointer">
            Reset all filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-[#EAE5DC] dark:border-[#F5F2EB]/15 space-y-2">
          <p className="font-display text-xl font-medium">No dishes match those filters</p>
          <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            Try raising your price ceiling or clearing your search query.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-2 px-4 py-2 rounded-lg bg-[#E86A50] text-white text-xs font-medium cursor-pointer"
          >
            Show all dishes
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((dish) => (
            <FoodCard key={dish.id} dish={dish} />
          ))}
        </div>
      )}
    </div>
  );
};
