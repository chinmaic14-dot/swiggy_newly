import React, { useState } from 'react';
import { ArrowRight, MapPin, Search, ShieldCheck, Star, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CUISINE_CATEGORIES } from '../data/seedData';
import { FOOD_IMAGES } from '../data/images';
import { FoodCard } from '../components/FoodCard';
import { FoodLensAudioPlayer, FoodLensVideoPlayer } from '../components/FoodLensMedia';
import { CuisineCategory } from '../types';

export const HomePage: React.FC = () => {
  const {
    dishes,
    restaurants,
    reviews,
    location,
    navigate,
    setSearchQuery,
    promo,
    applyCoupon,
    setCartOpen,
  } = useApp();

  const [heroInput, setHeroInput] = useState('');
  const [activeCuisine, setActiveCuisine] = useState<CuisineCategory | 'All'>('All');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(heroInput.trim());
    navigate('explore');
  };

  const filteredPool =
    activeCuisine === 'All' ? dishes : dishes.filter((d) => d.cuisine === activeCuisine);

  const trending = [...filteredPool]
    .sort((a, b) => b.activity.ordersToday - a.activity.ordersToday)
    .slice(0, 4);

  const mostReordered = [...dishes]
    .sort((a, b) => b.activity.repeatOrderPct - a.activity.repeatOrderPct)
    .slice(0, 4);

  const favourites = [...dishes].sort((a, b) => b.rating - a.rating).slice(0, 4);

  const hiddenGems = dishes.filter((d) => d.isHiddenGem).slice(0, 4);

  const recentlyDiscovered = dishes.filter((d) => d.isRecentlyDiscovered).slice(0, 4);

  const recommended = dishes.filter((d) => d.isRecommended).slice(0, 4);

  const voices = reviews.filter((r) => r.moderationStatus === 'approved' && r.mediaType !== 'none').slice(0, 3);

  const handleApplyPromo = () => {
    applyCoupon(promo.code);
    setCartOpen(true);
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-12 lg:py-16 grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-2 text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#E86A50]" />
              <span>{location.locality}{location.city ? `, ${location.city}` : ''}</span>
              <span aria-hidden="true">·</span>
              <span>Real Food. Real People.</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.08] text-[#1A1A1D] dark:text-[#F5F2EB] text-balance">
              Discover what your neighbourhood is eating.
            </h1>

            <p className="text-base text-[#1A1A1D]/72 dark:text-[#F5F2EB]/72 max-w-xl leading-relaxed">
              Find the buzz. Taste the proof. Compare dish-level bestsellers on CraveIQ, hear verified audio and video reviews on FoodLens, and stay connected post-delivery with Trackvora.
            </p>

            {/* Location-Aware Search */}
            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
            >
              <div className="flex-1 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/14 focus-within:border-[#E86A50]">
                <Search className="w-4 h-4 text-[#1A1A1D]/45 dark:text-[#F5F2EB]/45 shrink-0" />
                <input
                  type="text"
                  value={heroInput}
                  onChange={(e) => setHeroInput(e.target.value)}
                  placeholder="Search Masala Dosa, Butter Chicken, Pizza..."
                  className="flex-1 bg-transparent text-sm outline-none text-[#1A1A1D] dark:text-[#F5F2EB] placeholder:text-[#1A1A1D]/45 dark:placeholder:text-[#F5F2EB]/45"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-[#E86A50] hover:bg-[#d85c43] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Search Nearby
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('craveiq')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] text-sm font-medium hover:bg-[#E86A50] dark:hover:bg-[#E86A50] dark:hover:text-white transition-colors cursor-pointer"
              >
                Explore Nearby
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('explore')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/18 text-sm font-medium text-[#1A1A1D] dark:text-[#F5F2EB] hover:border-[#E86A50] transition-colors cursor-pointer"
              >
                View Trending Food
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#EAE5DC] dark:border-[#F5F2EB]/12 min-h-[300px]">
            <img
              src={FOOD_IMAGES.heroSpread}
              alt="Neighborhood feast featuring Masala Dosa, wood-fired Margherita pizza, and butter chicken"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-[#F5F2EB]">
              <div>
                <p className="text-xs opacity-80">Live radius · Demo Data counters</p>
                <p className="font-display text-xl font-semibold mt-0.5">
                  {restaurants.length} kitchens active around {location.locality}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('craveiq')}
                className="px-3 py-1.5 rounded-lg bg-[#F5F2EB]/92 text-[#121214] text-xs font-medium hover:bg-white transition-colors shrink-0 cursor-pointer"
              >
                Open Map
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 space-y-16">
        {/* Restrained 30% OFF Campaign Banner */}
        {promo.active && (
          <section className="rounded-2xl bg-[#141923] dark:bg-[#1C1C20] text-[#F5F2EB] border border-[#F5F2EB]/10 px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start md:items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#E86A50]/18 text-[#E86A50] flex items-center justify-center shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-lg font-semibold leading-tight">
                  30% OFF your neighborhood order with <span className="font-mono text-[#E5A93C]">{promo.code}</span>
                </p>
                <p className="text-xs text-[#F5F2EB]/70 mt-0.5">
                  Minimum order ₹{promo.minOrder} · Maximum discount ₹{promo.maxDiscount} · Demo Campaign
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleApplyPromo}
              className="px-5 py-2.5 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Apply {promo.code} to Cart
            </button>
          </section>
        )}

        {/* Categories */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">Browse by Cuisine</h2>
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="text-xs font-medium text-[#E86A50] hover:underline cursor-pointer"
            >
              View full menu
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(['All', ...CUISINE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCuisine(cat)}
                className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  activeCuisine === cat
                    ? 'bg-[#1A1A1D] text-[#FAF7F2] border-[#1A1A1D] dark:bg-[#F5F2EB] dark:text-[#121214] dark:border-[#F5F2EB]'
                    : 'bg-[#FFFFFF] dark:bg-[#1C1C20] border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75 hover:border-[#E86A50]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Trending Near You */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold">Trending Near You</h2>
              <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
                Highest verified order momentum near {location.locality} · Demo Data
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('craveiq')}
              className="text-xs font-medium text-[#E86A50] hover:underline whitespace-nowrap cursor-pointer"
            >
              Compare on CraveIQ
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trending.map((dish) => (
              <FoodCard
                key={dish.id}
                dish={dish}
                evidenceLabel={`${dish.activity.ordersToday} orders today (Demo Data)`}
              />
            ))}
          </div>
        </section>

        {/* Most Reordered */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold">Most Reordered</h2>
              <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
                Dishes locals come back for week after week · Demo Data
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mostReordered.map((dish) => (
              <FoodCard
                key={dish.id}
                dish={dish}
                evidenceLabel={`${dish.activity.repeatOrderPct}% repeat orders (Demo Data)`}
              />
            ))}
          </div>
        </section>

        {/* Real Customer Voices (FoodLens) */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold">Real Customer Voices</h2>
              <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
                Playable audio and video testimonials from verified FoodLens diners · Demo Data
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('foodlens')}
              className="text-xs font-medium text-[#E86A50] hover:underline whitespace-nowrap cursor-pointer"
            >
              Open FoodLens Hub
            </button>
          </div>
          <div className="grid lg:grid-cols-3 gap-6">
            {voices.map((rev) => {
              const dish = dishes.find((d) => d.id === rev.dishId);
              const rest = restaurants.find((r) => r.id === rev.restaurantId);
              return (
                <article
                  key={rev.id}
                  className="bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 rounded-xl p-5 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{rev.authorName}</p>
                      <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                        {dish?.name} · {rest?.name}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[#E5A93C]">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {rev.overallFoodScore.toFixed(1)}
                    </span>
                  </div>

                  {rev.mediaType === 'video' ? (
                    <FoodLensVideoPlayer
                      src={rev.mediaUrl}
                      mediaBlobId={rev.mediaBlobId}
                      thumbnail={rev.mediaThumbnail || dish?.image}
                      externalLink={rev.externalVideoLink}
                      title={`${dish?.name} review video`}
                      dishName={dish?.name}
                      restaurantName={rest?.name}
                      momentTag={rev.foodMomentTag}
                      captionScript={rev.text}
                      durationSec={rev.mediaDurationSec}
                      ratings={rev.ratings}
                    />
                  ) : rev.mediaType === 'audio' ? (
                    <FoodLensAudioPlayer
                      src={rev.mediaUrl}
                      mediaBlobId={rev.mediaBlobId}
                      durationSec={rev.mediaDurationSec}
                      spokenScript={`${dish?.name || 'Dish'} from ${rest?.name || 'kitchen'}. ${rev.text}`}
                      label={`${dish?.name || 'Dish'} · ${rev.foodMomentTag || 'Voice Review'}`}
                    />
                  ) : null}

                  <p className="text-sm text-[#1A1A1D]/80 dark:text-[#F5F2EB]/80 leading-relaxed">
                    "{rev.text}"
                  </p>

                  <div className="mt-auto pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                    <span className="inline-flex items-center gap-1 text-[#4FB286] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified Purchase
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('dish-detail', { dishId: rev.dishId, restaurantId: rev.restaurantId })}
                      className="text-[#E86A50] hover:underline cursor-pointer"
                    >
                      View Dish
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Customer Favourites */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">Customer Favourites</h2>
            <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
              Top-scored food quality across Taste, Quantity, Freshness, and Packaging
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favourites.map((dish) => (
              <FoodCard key={dish.id} dish={dish} evidenceLabel={`${dish.rating.toFixed(1)} food score`} />
            ))}
          </div>
        </section>

        {/* Hidden Gems & Recently Discovered */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">Hidden Gems</h2>
            <p className="text-sm text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-1">
              Independent kitchens with standout ratings and loyal repeat regulars
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {hiddenGems.map((dish) => (
              <FoodCard key={dish.id} dish={dish} evidenceLabel={`Hidden Gem · ${dish.activity.ordersToday} today`} />
            ))}
          </div>
        </section>

        <section className="grid lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">Recently Discovered</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              {recentlyDiscovered.slice(0, 2).map((dish) => (
                <FoodCard key={dish.id} dish={dish} evidenceLabel="New neighborhood buzz" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">Recommended for You</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              {recommended.slice(0, 2).map((dish) => (
                <FoodCard key={dish.id} dish={dish} evidenceLabel={`${dish.activity.uniqueCustomers7d} diners this week`} />
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
