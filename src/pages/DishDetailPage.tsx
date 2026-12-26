import React from 'react';
import { ArrowLeft, Heart, MapPin, Plus, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodImage } from '../components/FoodImage';
import { Sparkline } from '../components/Sparkline';
import { FoodLensAudioPlayer, FoodLensVideoPlayer } from '../components/FoodLensMedia';
import { formatDistance } from '../services/locationService';

export const DishDetailPage: React.FC = () => {
  const {
    selectedDishId,
    dishes,
    restaurants,
    reviews,
    addToCart,
    favourites,
    toggleFavourite,
    getRestaurantDistanceKm,
    navigate,
    openRatingModal,
    setCraveDishFilter,
  } = useApp();

  const dish = dishes.find((d) => d.id === selectedDishId) || dishes[0];
  if (!dish) return null;

  const restaurant = restaurants.find((r) => r.id === dish.restaurantId);
  const isFav = favourites.includes(dish.id);
  const dist = restaurant ? getRestaurantDistanceKm(restaurant) : 0;

  // Compare exact same dish across nearby kitchens
  const sameDishCompetitors = dishes
    .filter((d) => d.canonicalKey === dish.canonicalKey)
    .sort((a, b) => b.activity.ordersToday - a.activity.ordersToday);

  const dishReviews = reviews.filter((r) => r.dishId === dish.id && r.moderationStatus === 'approved');

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 space-y-12 pb-20">
      <button
        type="button"
        onClick={() => navigate('explore')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 hover:text-[#E86A50] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Explore
      </button>

      {/* Contiguous PDP Module */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
          <FoodImage src={dish.image} alt={dish.name} aspectClass="aspect-[4/3]" />
        </div>

        <div className="lg:col-span-6 p-6 sm:p-8 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-5">
          <div className="flex items-center justify-between text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            <span>
              {dish.cuisine} · {dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} · {dish.prepMinutes} min prep
            </span>
            <button
              type="button"
              onClick={() => toggleFavourite(dish.id)}
              className="inline-flex items-center gap-1 hover:text-[#E86A50] cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E86A50] text-[#E86A50]' : ''}`} />
              {isFav ? 'Saved' : 'Save'}
            </button>
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">{dish.name}</h1>
            <button
              type="button"
              onClick={() => restaurant && navigate('restaurant-detail', { restaurantId: restaurant.id })}
              className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 hover:text-[#E86A50] cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#E86A50]" />
              {restaurant?.name} · {formatDistance(dist)}
            </button>
          </div>

          <p className="text-sm text-[#1A1A1D]/78 dark:text-[#F5F2EB]/78 leading-relaxed">
            {dish.description}
          </p>

          <div className="flex items-center gap-4 text-sm tabular-nums">
            <span className="inline-flex items-center gap-1 font-semibold text-[#E5A93C]">
              <Star className="w-4 h-4 fill-current" />
              {dish.rating.toFixed(1)}
            </span>
            <span className="text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
              {dish.reviewCount} verified reviews
            </span>
            {dish.calories && (
              <span className="text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
                {dish.calories} kcal
              </span>
            )}
          </div>

          <div className="py-4 border-y border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">Local demand · Demo Data</p>
              <p className="font-mono text-base font-semibold tabular-nums">
                {dish.activity.ordersToday} orders today · {dish.activity.repeatOrderPct}% repeat
              </p>
            </div>
            <Sparkline data={dish.activity.dailyTrend7d} width={116} height={34} />
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="font-mono text-2xl font-semibold tabular-nums">₹{dish.price}</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => openRatingModal({ dishId: dish.id, restaurantId: dish.restaurantId })}
                className="px-4 py-3 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium hover:border-[#E5A93C] cursor-pointer"
              >
                Rate Dish
              </button>
              <button
                type="button"
                disabled={!dish.isAvailable}
                onClick={() => addToCart(dish.id, 1)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E86A50] hover:bg-[#d85c43] text-white text-sm font-medium disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Compare This Dish Nearby */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold">Compare This Dish Nearby</h2>
            <p className="text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mt-0.5">
              Exact dish-level comparison across kitchens serving <strong>{dish.name}</strong> · Demo Data
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCraveDishFilter(dish.canonicalKey);
              navigate('craveiq');
            }}
            className="text-xs font-medium text-[#E86A50] hover:underline cursor-pointer"
          >
            Compare on CraveIQ Map
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#EAE5DC] dark:border-[#F5F2EB]/10 bg-[#FFFFFF] dark:bg-[#1C1C20]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                <th className="py-3 px-4 font-medium">Restaurant</th>
                <th className="py-3 px-4 font-medium">Distance</th>
                <th className="py-3 px-4 font-medium">Price</th>
                <th className="py-3 px-4 font-medium">Today Orders</th>
                <th className="py-3 px-4 font-medium">Repeat %</th>
                <th className="py-3 px-4 font-medium">Food Score</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/8 tabular-nums">
              {sameDishCompetitors.map((cand) => {
                const rest = restaurants.find((r) => r.id === cand.restaurantId);
                const dKm = rest ? getRestaurantDistanceKm(rest) : 0;
                const isCurrent = cand.id === dish.id;
                return (
                  <tr
                    key={cand.id}
                    className={isCurrent ? 'bg-[#E86A50]/[0.05]' : 'hover:bg-[#FAF7F2]/60 dark:hover:bg-[#121214]/40'}
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => navigate('dish-detail', { dishId: cand.id, restaurantId: cand.restaurantId })}
                        className="font-medium hover:text-[#E86A50] text-left cursor-pointer"
                      >
                        {rest?.name} {isCurrent && <span className="text-[11px] text-[#E86A50] ml-1">(Viewing)</span>}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{formatDistance(dKm)}</td>
                    <td className="py-3 px-4 font-mono text-xs">₹{cand.price}</td>
                    <td className="py-3 px-4 font-mono text-xs">{cand.activity.ordersToday}</td>
                    <td className="py-3 px-4 font-mono text-xs">{cand.activity.repeatOrderPct}%</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#E5A93C]">{cand.rating.toFixed(1)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => addToCart(cand.id, 1)}
                        className="px-3 py-1.5 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] text-xs font-medium hover:bg-[#E86A50] dark:hover:bg-[#E86A50] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        Order
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">FoodLens Reviews ({dishReviews.length})</h2>
        {dishReviews.length === 0 ? (
          <p className="text-sm text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            No media reviews for this specific dish yet. Be the first to share one.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {dishReviews.map((rev) => (
              <article
                key={rev.id}
                className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{rev.authorName}</p>
                  <span className="font-mono text-sm font-semibold text-[#E5A93C] tabular-nums">
                    {rev.overallFoodScore.toFixed(1)} / 5
                  </span>
                </div>
                {rev.mediaType === 'video' && (
                  <FoodLensVideoPlayer
                    src={rev.mediaUrl}
                    mediaBlobId={rev.mediaBlobId}
                    thumbnail={rev.mediaThumbnail || dish.image}
                    externalLink={rev.externalVideoLink}
                    dishName={dish.name}
                    restaurantName={restaurant?.name}
                    momentTag={rev.foodMomentTag}
                    captionScript={rev.text}
                    durationSec={rev.mediaDurationSec}
                    ratings={rev.ratings}
                  />
                )}
                {rev.mediaType === 'audio' && (
                  <FoodLensAudioPlayer
                    src={rev.mediaUrl}
                    mediaBlobId={rev.mediaBlobId}
                    durationSec={rev.mediaDurationSec}
                    spokenScript={`${dish.name} from ${restaurant?.name || 'kitchen'}. ${rev.text}`}
                    label={`${dish.name} · ${rev.foodMomentTag || 'Voice Review'}`}
                  />
                )}
                <p className="text-sm text-[#1A1A1D]/80 dark:text-[#F5F2EB]/80">{rev.text}</p>
                {rev.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4FB286]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Purchase
                  </span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
