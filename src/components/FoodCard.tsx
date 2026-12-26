import React from 'react';
import { Heart, Plus, Star } from 'lucide-react';
import { Dish } from '../types';
import { useApp } from '../context/AppContext';
import { formatDistance } from '../services/locationService';
import { FoodImage } from './FoodImage';

interface FoodCardProps {
  dish: Dish;
  evidenceLabel?: string;
}

export const FoodCard: React.FC<FoodCardProps> = ({ dish, evidenceLabel }) => {
  const {
    restaurants,
    getRestaurantDistanceKm,
    addToCart,
    navigate,
    favourites,
    toggleFavourite,
  } = useApp();

  const restaurant = restaurants.find((r) => r.id === dish.restaurantId);
  const distanceKm = restaurant ? getRestaurantDistanceKm(restaurant) : 0;
  const isFav = favourites.includes(dish.id);
  const evidence = evidenceLabel || `${dish.activity.ordersToday} orders today (Demo Data)`;

  return (
    <article className="group flex flex-col bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <button
        type="button"
        onClick={() => navigate('dish-detail', { dishId: dish.id, restaurantId: dish.restaurantId })}
        className="relative text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A50]"
      >
        <FoodImage src={dish.image} alt={`${dish.name} from ${restaurant?.name || ''}`} aspectClass="aspect-[4/3]" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/20 to-transparent pointer-events-none" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-[#F5F2EB]/95 font-medium">
          <span className="truncate">{evidence}</span>
          <span className="font-mono tabular-nums shrink-0 ml-2">{dish.prepMinutes} min</span>
        </div>
      </button>

      <div className="flex flex-col flex-1 p-4 gap-2.5">
        {/* Quiet 1-line unboxed metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate">{dish.cuisine}</span>
            <span aria-hidden="true">·</span>
            <span className={dish.isVeg ? 'text-[#4FB286]' : 'text-[#E86A50]'}>
              {dish.isVeg ? 'Veg' : 'Non-Veg'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => toggleFavourite(dish.id)}
            aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
            className="p-1 -m-1 text-[#1A1A1D]/50 dark:text-[#F5F2EB]/50 hover:text-[#E86A50] transition-colors shrink-0"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E86A50] text-[#E86A50]' : ''}`} />
          </button>
        </div>

        {/* Title & Restaurant */}
        <div>
          <button
            type="button"
            onClick={() => navigate('dish-detail', { dishId: dish.id, restaurantId: dish.restaurantId })}
            className="text-left block w-full"
          >
            <h3 className="font-display text-lg font-semibold leading-snug text-[#1A1A1D] dark:text-[#F5F2EB] group-hover:text-[#E86A50] transition-colors line-clamp-1">
              {dish.name}
            </h3>
          </button>
          <button
            type="button"
            onClick={() => navigate('restaurant-detail', { restaurantId: dish.restaurantId })}
            className="text-xs text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 hover:underline mt-0.5 truncate max-w-full"
          >
            {restaurant?.name || 'Local Kitchen'} · {formatDistance(distanceKm)}
          </button>
        </div>

        {/* Rating & Verification */}
        <div className="flex items-center gap-2 text-xs text-[#1A1A1D]/75 dark:text-[#F5F2EB]/75 tabular-nums">
          <span className="inline-flex items-center gap-1 font-medium text-[#1A1A1D] dark:text-[#F5F2EB]">
            <Star className="w-3.5 h-3.5 fill-[#E5A93C] text-[#E5A93C]" />
            {dish.rating.toFixed(1)}
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>{dish.reviewCount} verified reviews</span>
          {!dish.isAvailable && (
            <>
              <span aria-hidden="true" className="opacity-40">·</span>
              <span className="text-[#E86A50] font-medium">Unavailable</span>
            </>
          )}
        </div>

        {/* Footer price + Add to Cart */}
        <div className="mt-auto pt-3 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between gap-2">
          <span className="font-mono text-base font-semibold tabular-nums text-[#1A1A1D] dark:text-[#F5F2EB]">
            ₹{dish.price}
          </span>
          <button
            type="button"
            disabled={!dish.isAvailable}
            onClick={() => addToCart(dish.id, 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] hover:bg-[#E86A50] dark:hover:bg-[#E86A50] dark:hover:text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {dish.isAvailable ? 'Add to Cart' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
};
