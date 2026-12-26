import React from 'react';
import { ArrowLeft, Clock, MapPin, ShieldCheck, Star, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDistance } from '../services/locationService';
import { FoodImage } from '../components/FoodImage';
import { FoodCard } from '../components/FoodCard';
import { Sparkline } from '../components/Sparkline';
import { FoodLensAudioPlayer, FoodLensVideoPlayer } from '../components/FoodLensMedia';

export const RestaurantDetailPage: React.FC = () => {
  const {
    selectedRestaurantId,
    restaurants,
    dishes,
    reviews,
    getRestaurantDistanceKm,
    navigate,
    openRatingModal,
  } = useApp();

  const restaurant = restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];
  if (!restaurant) return null;

  const menuDishes = dishes.filter((d) => d.restaurantId === restaurant.id);
  const restReviews = reviews.filter(
    (r) => r.restaurantId === restaurant.id && r.moderationStatus === 'approved'
  );
  const dist = getRestaurantDistanceKm(restaurant);

  const paramEntries = [
    { label: 'Taste & Quality', value: restaurant.parameterAverages.taste },
    { label: 'Quantity', value: restaurant.parameterAverages.quantity },
    { label: 'Freshness', value: restaurant.parameterAverages.freshness },
    { label: 'Packaging', value: restaurant.parameterAverages.packaging },
  ];

  return (
    <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 space-y-12 pb-20">
      <button
        type="button"
        onClick={() => navigate('restaurants')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 hover:text-[#E86A50] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Restaurants
      </button>

      {/* Hero Split */}
      <div className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#EAE5DC] dark:border-[#F5F2EB]/12">
          <FoodImage src={restaurant.coverImage} alt={restaurant.name} aspectClass="aspect-[16/10]" />
        </div>
        <div className="lg:col-span-5 flex flex-col justify-between p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
              <span>{restaurant.cuisine}</span>
              <span aria-hidden="true">·</span>
              <span>{restaurant.priceTier}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#4FB286] font-medium">{restaurant.isOpen ? 'Open Now' : 'Closed'}</span>
            </div>
            <h1 className="font-display text-3xl font-semibold">{restaurant.name}</h1>
            <p className="text-sm text-[#1A1A1D]/72 dark:text-[#F5F2EB]/72 leading-relaxed">
              {restaurant.description}
            </p>
            <div className="space-y-1.5 text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 pt-2">
              <p className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E86A50]" />
                {restaurant.address} ({formatDistance(dist)} away)
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Est. delivery: {restaurant.deliveryMinutes}
              </p>
              {restaurant.activeOffer && (
                <p className="flex items-center gap-1.5 text-[#E5A93C] font-medium">
                  <Tag className="w-3.5 h-3.5" />
                  {restaurant.activeOffer}
                </p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">CraveIQ · 7-day trend (Demo)</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {restaurant.activity.ordersToday} orders today
              </p>
              <p className="text-[11px] text-[#4FB286] tabular-nums">
                {restaurant.activity.repeatOrderPct}% repeat diners
              </p>
            </div>
            <Sparkline data={restaurant.activity.dailyTrend7d} width={120} height={38} />
          </div>
        </div>
      </div>

      {/* Parameter Ratings Breakdown */}
      <section className="grid md:grid-cols-5 gap-4">
        {paramEntries.map((p) => (
          <div
            key={p.label}
            className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10"
          >
            <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">{p.label}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums mt-1 text-[#E5A93C]">
              {p.value.toFixed(1)}
            </p>
            <div className="h-1.5 rounded-full bg-[#EAE5DC] dark:bg-[#F5F2EB]/10 mt-2 overflow-hidden">
              <div className="h-full bg-[#E5A93C]" style={{ width: `${(p.value / 5) * 100}%` }} />
            </div>
          </div>
        ))}
        <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#4FB286]/35">
          <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">Delivery Experience (Separate)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1 text-[#4FB286]">
            {restaurant.parameterAverages.delivery.toFixed(1)}
          </p>
          <div className="h-1.5 rounded-full bg-[#EAE5DC] dark:bg-[#F5F2EB]/10 mt-2 overflow-hidden">
            <div
              className="h-full bg-[#4FB286]"
              style={{ width: `${(restaurant.parameterAverages.delivery / 5) * 100}%` }}
            />
          </div>
        </div>
      </section>

      {/* Menu */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">Menu ({menuDishes.length})</h2>
          {menuDishes[0] && (
            <button
              type="button"
              onClick={() => openRatingModal({ dishId: menuDishes[0].id, restaurantId: restaurant.id })}
              className="text-xs font-medium text-[#E86A50] hover:underline cursor-pointer"
            >
              Rate a dish from this kitchen
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {menuDishes.map((dish) => (
            <FoodCard key={dish.id} dish={dish} />
          ))}
        </div>
      </section>

      {/* Verified Reviews */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-semibold">Verified FoodLens Reviews ({restReviews.length})</h2>
        {restReviews.length === 0 ? (
          <p className="text-sm text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
            No reviews yet. Be the first to rate this restaurant.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {restReviews.map((rev) => (
              <article
                key={rev.id}
                className="p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">{rev.authorName}</p>
                    <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                      {dishes.find((d) => d.id === rev.dishId)?.name}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#E5A93C] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {rev.overallFoodScore.toFixed(1)}
                  </span>
                </div>
                {rev.mediaType === 'video' && (
                  <FoodLensVideoPlayer
                    src={rev.mediaUrl}
                    mediaBlobId={rev.mediaBlobId}
                    thumbnail={rev.mediaThumbnail || dishes.find((d) => d.id === rev.dishId)?.image}
                    externalLink={rev.externalVideoLink}
                    dishName={dishes.find((d) => d.id === rev.dishId)?.name}
                    restaurantName={restaurant.name}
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
                    spokenScript={`${dishes.find((d) => d.id === rev.dishId)?.name || 'Dish'} from ${restaurant.name}. ${rev.text}`}
                    label={`${dishes.find((d) => d.id === rev.dishId)?.name || 'Dish'} · ${rev.foodMomentTag || 'Voice Review'}`}
                  />
                )}
                <p className="text-sm text-[#1A1A1D]/80 dark:text-[#F5F2EB]/80">{rev.text}</p>
                <div className="flex items-center gap-3 text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 pt-2 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 tabular-nums">
                  {rev.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-[#4FB286] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                  <span>Taste {rev.ratings.taste}</span>
                  <span>Qty {rev.ratings.quantity}</span>
                  <span>Fresh {rev.ratings.freshness}</span>
                  <span>Pack {rev.ratings.packaging}</span>
                  <span className="ml-auto text-[#4FB286]">Delivery {rev.ratings.delivery}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
