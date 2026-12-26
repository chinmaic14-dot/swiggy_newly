import React, { useMemo, useState } from 'react';
import { Award, Clock, MapPin, RefreshCw, Search, Star, TrendingUp, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CraveIQMap } from '../components/CraveIQMap';
import { Sparkline } from '../components/Sparkline';
import { RadiusOption, TimePeriod } from '../types';
import { formatDistance, LOCALITY_PRESETS } from '../services/locationService';

const RADIUS_OPTIONS: { value: RadiusOption; label: string }[] = [
  { value: 100, label: '100m' },
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 3000, label: '3km' },
  { value: 5000, label: '5km' },
];

const PERIOD_OPTIONS: { value: TimePeriod; label: string }[] = [
  { value: '60m', label: 'Last 60 minutes' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
];

function estimateDeliveryMinutes(distanceKm: number): number {
  return Math.max(10, Math.round(11 + distanceKm * 6.5));
}

export const CraveIQPage: React.FC = () => {
  const {
    restaurants,
    dishes,
    location,
    locationLoading,
    refreshLocation,
    setManualLocality,
    radius,
    setRadius,
    craveDishFilter,
    setCraveDishFilter,
    timePeriod,
    setTimePeriod,
    theme,
    getRestaurantDistanceKm,
    addToCart,
    navigate,
  } = useApp();

  const [selectedRestId, setSelectedRestId] = useState<string | null>(restaurants[0]?.id || null);
  const [dishSearch, setDishSearch] = useState('');

  // Unique dish groups that can be compared specifically
  const comparableDishes = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number }>();
    dishes.forEach((d) => {
      const existing = map.get(d.canonicalKey);
      if (existing) existing.count += 1;
      else map.set(d.canonicalKey, { key: d.canonicalKey, name: d.name, count: 1 });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [dishes]);

  const dishSearchSuggestions = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    if (!q) return comparableDishes.slice(0, 6);
    return comparableDishes.filter((d) => d.name.toLowerCase().includes(q)).slice(0, 8);
  }, [comparableDishes, dishSearch]);

  const getMetricValue = (act: { ordersLast60m: number; ordersToday: number; ordersLast7d: number }) =>
    timePeriod === '60m' ? act.ordersLast60m : timePeriod === 'today' ? act.ordersToday : act.ordersLast7d;

  // Restaurants serving the selected specific dish (never confuses overall restaurant volume with dish popularity!)
  const rankedEntries = useMemo(() => {
    const mode = craveDishFilter === '__all__' ? 'overall' : 'dish';
    if (mode === 'dish') {
      const matchingDishes = dishes.filter((d) => d.canonicalKey === craveDishFilter);
      return matchingDishes
        .map((d) => {
          const rest = restaurants.find((r) => r.id === d.restaurantId);
          if (!rest) return null;
          const distKm = getRestaurantDistanceKm(rest);
          return {
            restaurant: rest,
            dish: d,
            metric: getMetricValue(d.activity),
            orders60m: d.activity.ordersLast60m,
            uniqueCustomers: d.activity.uniqueCustomers7d,
            repeatPct: d.activity.repeatOrderPct,
            trend: d.activity.dailyTrend7d,
            distanceKm: distKm,
            etaMin: estimateDeliveryMinutes(distKm),
            inRadius: distKm * 1000 <= radius,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .sort((a, b) => b.metric - a.metric || a.distanceKm - b.distanceKm);
    }

    return restaurants
      .map((rest) => {
        const distKm = getRestaurantDistanceKm(rest);
        return {
          restaurant: rest,
          dish: null as (typeof dishes)[number] | null,
          metric: getMetricValue(rest.activity),
          orders60m: rest.activity.ordersLast60m,
          uniqueCustomers: rest.activity.uniqueCustomers7d,
          repeatPct: rest.activity.repeatOrderPct,
          trend: rest.activity.dailyTrend7d,
          distanceKm: distKm,
          etaMin: estimateDeliveryMinutes(distKm),
          inRadius: distKm * 1000 <= radius,
        };
      })
      .sort((a, b) => b.metric - a.metric || a.distanceKm - b.distanceKm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craveDishFilter, dishes, restaurants, timePeriod, radius, getRestaurantDistanceKm]);

  const inRadiusEntries = rankedEntries.filter((e) => e.inRadius);
  const topMetric = inRadiusEntries[0]?.metric ?? 0;
  const topRestaurantIds =
    topMetric > 0
      ? inRadiusEntries.filter((e) => e.metric === topMetric).map((e) => e.restaurant.id)
      : [];
  const hasTie = topRestaurantIds.length > 1;

  // Present Local Intelligence Snapshot & Estimates
  const intelligenceStats = useMemo(() => {
    const scope = inRadiusEntries.length > 0 ? inRadiusEntries : rankedEntries;
    const totalOrders = scope.reduce((sum, e) => sum + e.metric, 0);
    const total60m = scope.reduce((sum, e) => sum + e.orders60m, 0);

    // Trend momentum ratio comparing most recent day to average of earlier days in 7d curve
    const avgMomentum =
      scope.reduce((sum, e) => {
        const t = e.trend;
        if (!t || t.length < 2) return sum + 1;
        const earlyAvg = t.slice(0, -1).reduce((a, b) => a + b, 0) / (t.length - 1);
        const latest = t[t.length - 1];
        return sum + (earlyAvg > 0 ? Math.min(1.35, Math.max(0.85, latest / earlyAvg)) : 1);
      }, 0) / Math.max(1, scope.length);

    const nextHourEstimate = Math.max(1, Math.round(total60m * avgMomentum));
    const momentumPct = Math.round((avgMomentum - 1) * 100);
    const avgEta = Math.round(scope.reduce((sum, e) => sum + e.etaMin, 0) / Math.max(1, scope.length));
    const minEta = scope.length > 0 ? Math.min(...scope.map((e) => e.etaMin)) : 12;
    const maxEta = scope.length > 0 ? Math.max(...scope.map((e) => e.etaMin)) : 28;
    const topLeader = scope[0] || null;
    const leaderSharePct =
      totalOrders > 0 && topLeader ? Math.round((topLeader.metric / totalOrders) * 100) : 0;

    return {
      totalOrders,
      total60m,
      nextHourEstimate,
      momentumPct,
      avgEta,
      minEta,
      maxEta,
      topLeader,
      leaderSharePct,
    };
  }, [inRadiusEntries, rankedEntries]);

  const metricLabelByRestId = useMemo(() => {
    const rec: Record<string, string> = {};
    const periodLabel = timePeriod === '60m' ? 'in 60 min' : timePeriod === 'today' ? 'today' : 'in 7 days';
    rankedEntries.forEach((e) => {
      rec[e.restaurant.id] = `${e.metric} orders ${periodLabel} · ~${e.etaMin} min ETA`;
    });
    return rec;
  }, [rankedEntries, timePeriod]);

  const activeEntry =
    rankedEntries.find((e) => e.restaurant.id === selectedRestId) || rankedEntries[0] || null;

  const activeDishName =
    craveDishFilter === '__all__'
      ? 'Overall Restaurant Volume'
      : comparableDishes.find((d) => d.key === craveDishFilter)?.name || craveDishFilter;

  const mapRestaurants =
    craveDishFilter === '__all__'
      ? restaurants
      : rankedEntries.map((e) => e.restaurant);

  const periodShortLabel =
    timePeriod === '60m' ? '60 min' : timePeriod === 'today' ? 'Today' : '7 days';

  const demandShareEntries = (inRadiusEntries.length > 0 ? inRadiusEntries : rankedEntries).slice(0, 5);
  const maxShareMetric = Math.max(1, ...demandShareEntries.map((e) => e.metric));
  const totalScopeMetric = Math.max(
    1,
    (inRadiusEntries.length > 0 ? inRadiusEntries : rankedEntries).reduce((s, e) => s + e.metric, 0)
  );

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E86A50] mb-1">CraveIQ Local Intelligence</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">What's happening around you?</h1>
          <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
            Zero-key live map &amp; Haversine ETA estimates paired with clearly labeled <strong>Demo Data</strong> demand analytics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
            <MapPin
              className={`w-3.5 h-3.5 ${
                location.source === 'gps' && location.permission === 'granted'
                  ? 'text-[#4FB286]'
                  : 'text-[#E5A93C]'
              }`}
            />
            {location.locality} · {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
          </span>
          {location.permission === 'denied' && (
            <span className="px-2.5 py-1.5 rounded-lg bg-[#E5A93C]/12 border border-[#E5A93C]/25 text-[#E5A93C] text-[11px] font-medium">
              Approximate pin (enable browser location for exact GPS)
            </span>
          )}
          <select
            aria-label="Switch neighborhood preset"
            value={
              LOCALITY_PRESETS.some((p) => p.name === location.locality) ? location.locality : ''
            }
            onChange={(e) => {
              const preset = LOCALITY_PRESETS.find((p) => p.name === e.target.value);
              if (preset) setManualLocality(preset);
            }}
            className="px-3 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs font-medium outline-none focus:border-[#E86A50] cursor-pointer"
          >
            <option value="" disabled>
              Switch area…
            </option>
            {LOCALITY_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}, {p.city}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => refreshLocation(false)}
            disabled={locationLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] font-medium cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${locationLoading ? 'animate-spin' : ''}`} />
            {location.permission === 'denied' ? 'Retry GPS' : 'Refresh GPS'}
          </button>
        </div>
      </div>

      {/* Presentation KPI Strip: Present Snapshot & Live Estimates */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <div className="flex items-center justify-between text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            <span>Kitchens in Boundary</span>
            <MapPin className="w-3.5 h-3.5 text-[#E86A50]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
            {inRadiusEntries.length}
            <span className="text-sm font-normal opacity-50"> / {restaurants.length}</span>
          </p>
          <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 mt-0.5">
            Within {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`} of {location.locality}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <div className="flex items-center justify-between text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            <span>Orders ({periodShortLabel})</span>
            <Users className="w-3.5 h-3.5 text-[#E5A93C]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
            {intelligenceStats.totalOrders.toLocaleString()}
          </p>
          <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 mt-0.5">
            Demo Data · {activeDishName}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <div className="flex items-center justify-between text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            <span>Next 60m Estimate</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#4FB286]" />
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <p className="font-mono text-2xl font-semibold tabular-nums">
              ~{intelligenceStats.nextHourEstimate}
            </p>
            <span
              className={`font-mono text-[11px] font-medium tabular-nums ${
                intelligenceStats.momentumPct >= 0 ? 'text-[#4FB286]' : 'text-[#E86A50]'
              }`}
            >
              {intelligenceStats.momentumPct >= 0 ? '+' : ''}
              {intelligenceStats.momentumPct}% pace
            </span>
          </div>
          <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 mt-0.5">
            Projected from 7d trend · Demo Data
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10">
          <div className="flex items-center justify-between text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            <span>Present Delivery ETA</span>
            <Clock className="w-3.5 h-3.5 text-[#E86A50]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
            {intelligenceStats.minEta}–{intelligenceStats.maxEta} <span className="text-sm font-normal opacity-60">min</span>
          </p>
          <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55 mt-0.5">
            Avg ~{intelligenceStats.avgEta} min · Live distance estimate
          </p>
        </div>
      </div>

      {/* Control Strip: Radius + Time Period + Dish-Specific Comparison */}
      <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Dish-specific search */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 focus-within:border-[#E86A50]">
                <Search className="w-4 h-4 opacity-50 shrink-0" />
                <input
                  type="text"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Compare specific dish (e.g. Masala Dosa)..."
                  className="flex-1 bg-transparent text-xs outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {dishSearchSuggestions.slice(0, 4).map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => {
                    setCraveDishFilter(d.key);
                    setDishSearch('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    craveDishFilter === d.key
                      ? 'bg-[#E5A93C] text-[#121214] border-[#E5A93C]'
                      : 'border-[#EAE5DC] dark:border-[#F5F2EB]/14 hover:border-[#E86A50]'
                  }`}
                >
                  {d.name} {d.count > 1 ? `(${d.count})` : ''}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCraveDishFilter('__all__')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  craveDishFilter === '__all__'
                    ? 'bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214]'
                    : 'border-[#EAE5DC] dark:border-[#F5F2EB]/14 hover:border-[#E86A50]'
                }`}
              >
                All Kitchens
              </button>
            </div>
          </div>

          {/* Time Period Switcher */}
          <div className="flex items-center gap-1 bg-[#FAF7F2] dark:bg-[#121214] p-1 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/12 shrink-0">
            {PERIOD_OPTIONS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setTimePeriod(p.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  timePeriod === p.value
                    ? 'bg-[#FFFFFF] dark:bg-[#1C1C20] text-[#1A1A1D] dark:text-[#F5F2EB] shadow-xs'
                    : 'text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Radius Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/8">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">Search boundary radius:</span>
            <div className="flex items-center gap-1">
              {RADIUS_OPTIONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRadius(r.value)}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs font-medium transition-colors cursor-pointer ${
                    radius === r.value
                      ? 'bg-[#E86A50] text-white'
                      : 'bg-[#FAF7F2] dark:bg-[#121214] text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 hover:text-[#E86A50]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
            Comparing: <strong className="text-[#1A1A1D] dark:text-[#F5F2EB]">{activeDishName}</strong> ·{' '}
            <span className="tabular-nums">{inRadiusEntries.length} in radius</span>
            {hasTie && (
              <span className="ml-2 text-[#E5A93C] font-medium">
                Tie detected for #1 ({topMetric} orders each)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Synced Map + Sidebar */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 min-h-[460px] lg:min-h-[580px]">
          <CraveIQMap
            location={location}
            radius={radius}
            restaurants={mapRestaurants}
            selectedRestaurantId={selectedRestId}
            topRestaurantIds={topRestaurantIds}
            theme={theme}
            onSelectRestaurant={(id) => setSelectedRestId(id)}
            metricLabelByRestId={metricLabelByRestId}
          />
        </div>

        {/* Synced Ranking Sidebar */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex-1 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                {craveDishFilter === '__all__' ? 'Kitchen Ranking' : `${activeDishName} Ranking`}
              </h2>
              <span className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">Demo Data</span>
            </div>

            <div className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8 overflow-y-auto max-h-[300px]">
              {rankedEntries.map((entry) => {
                const isTop = topRestaurantIds.includes(entry.restaurant.id);
                const isSelected = activeEntry?.restaurant.id === entry.restaurant.id;
                return (
                  <button
                    key={`${entry.restaurant.id}-${entry.dish?.id || 'all'}`}
                    type="button"
                    onClick={() => setSelectedRestId(entry.restaurant.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E86A50]/[0.08]'
                        : 'hover:bg-[#FAF7F2] dark:hover:bg-[#121214]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {isTop && (
                          <Award className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                        )}
                        <p className="text-sm font-semibold truncate">{entry.restaurant.name}</p>
                        {!entry.inRadius && (
                          <span className="text-[10px] text-[#1A1A1D]/45 dark:text-[#F5F2EB]/45 shrink-0">
                            (Outside radius)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 tabular-nums mt-0.5">
                        {formatDistance(entry.distanceKm)} · ~{entry.etaMin} min
                        {entry.dish ? ` · ₹${entry.dish.price}` : ` · ${entry.restaurant.cuisine}`}
                        {isTop && hasTie ? ' · Tied #1' : isTop ? ' · #1 Bestseller' : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold tabular-nums text-[#E86A50]">
                        {entry.metric}
                      </p>
                      <p className="text-[10px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">
                        orders
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-Restaurant Activity Detail Panel */}
          {activeEntry && (
            <div className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-[#E5A93C]">
                    {topRestaurantIds.includes(activeEntry.restaurant.id)
                      ? hasTie
                        ? 'Tied #1 Bestseller in Radius'
                        : '#1 Bestseller in Radius'
                      : 'Local Activity Snapshot'}
                  </p>
                  <h3 className="font-display text-xl font-semibold">{activeEntry.restaurant.name}</h3>
                  <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                    {formatDistance(activeEntry.distanceKm)} away · ~{activeEntry.etaMin} min est. ETA ({activeEntry.restaurant.deliveryMinutes})
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#E5A93C] tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {(activeEntry.dish?.rating ?? activeEntry.restaurant.rating).toFixed(1)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#EAE5DC] dark:border-[#F5F2EB]/10 tabular-nums">
                <div>
                  <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">Last 60m</p>
                  <p className="font-mono text-base font-semibold">
                    {activeEntry.dish?.activity.ordersLast60m ?? activeEntry.restaurant.activity.ordersLast60m}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">Today</p>
                  <p className="font-mono text-base font-semibold">
                    {activeEntry.dish?.activity.ordersToday ?? activeEntry.restaurant.activity.ordersToday}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">Repeat %</p>
                  <p className="font-mono text-base font-semibold text-[#4FB286]">
                    {activeEntry.repeatPct}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70">
                  <p className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#E86A50]" />
                    {activeEntry.uniqueCustomers >= 5
                      ? `${activeEntry.uniqueCustomers} unique customers (7d)`
                      : 'Hidden (min 5 customer privacy rule)'}
                  </p>
                  <p className="text-[11px] opacity-60 mt-0.5">7-day demand curve (Demo Data)</p>
                </div>
                <Sparkline data={activeEntry.trend} width={110} height={34} />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (activeEntry.dish) {
                      addToCart(activeEntry.dish.id, 1);
                    } else {
                      navigate('restaurant-detail', { restaurantId: activeEntry.restaurant.id });
                    }
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  {activeEntry.dish ? `Order ${activeEntry.dish.name} · ₹${activeEntry.dish.price}` : 'View Restaurant Menu'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate('restaurant-detail', { restaurantId: activeEntry.restaurant.id })
                  }
                  className="px-4 py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium hover:border-[#E86A50] cursor-pointer"
                >
                  Details
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Presentation Demand Share & ETA Comparison */}
      <section className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Local Demand Share · {activeDishName}
            </h2>
            <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 mt-0.5">
              Share of {inRadiusEntries.length > 0 ? 'in-radius' : 'nearby'} orders ({periodShortLabel}) with live Haversine distance &amp; ETA estimate · <strong>Demo Data</strong>
            </p>
          </div>
          {intelligenceStats.topLeader && (
            <span className="text-xs text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 tabular-nums">
              Leader: <strong className="text-[#E5A93C]">{intelligenceStats.topLeader.restaurant.name}</strong> ({intelligenceStats.leaderSharePct}% share)
            </span>
          )}
        </div>

        <div className="space-y-3">
          {demandShareEntries.map((entry, idx) => {
            const widthPct = Math.max(4, Math.round((entry.metric / maxShareMetric) * 100));
            const sharePct = Math.round((entry.metric / totalScopeMetric) * 100);
            const isLeader = idx === 0;
            return (
              <button
                key={`share-${entry.restaurant.id}-${entry.dish?.id || 'all'}`}
                type="button"
                onClick={() => setSelectedRestId(entry.restaurant.id)}
                className="w-full text-left group cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs mb-1 gap-3">
                  <span className="font-medium truncate group-hover:text-[#E86A50] transition-colors">
                    {idx + 1}. {entry.restaurant.name}
                    <span className="font-normal opacity-55 ml-2">
                      {formatDistance(entry.distanceKm)} · ~{entry.etaMin} min ETA
                    </span>
                  </span>
                  <span className="font-mono tabular-nums shrink-0 opacity-85">
                    {entry.metric} orders <span className="opacity-55">({sharePct}%)</span>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#FAF7F2] dark:bg-[#121214] overflow-hidden border border-[#EAE5DC]/70 dark:border-[#F5F2EB]/8">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isLeader ? 'bg-[#E5A93C]' : 'bg-[#E86A50]'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
