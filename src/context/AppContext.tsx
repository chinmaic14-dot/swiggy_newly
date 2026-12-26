import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  ApiIntegrationsConfig,
  AppPage,
  CartItem,
  DeliveryPartner,
  Dish,
  FoodMomentTag,
  GeoLocationState,
  NotificationItem,
  Order,
  OrderStatus,
  ParameterRatings,
  PromoCampaign,
  RadiusOption,
  Restaurant,
  ReturnConnectCategory,
  ReturnConnectMessage,
  ReturnConnectStatus,
  ReturnConnectTicket,
  Review,
  SavedAddress,
  TimePeriod,
  UserProfile,
  UserRole,
} from '../types';
import {
  SEED_ADDRESSES,
  SEED_DELIVERY_PARTNERS,
  SEED_DISHES,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PROFILE,
  SEED_PROMO,
  SEED_RESTAURANTS,
  SEED_RETURN_CONNECT,
  SEED_REVIEWS,
} from '../data/seedData';
import {
  DEFAULT_LOCATION,
  LocalityPreset,
  applyOffsetCoords,
  calculateDistanceKm,
  loadSavedLocation,
  persistLocation,
  requestLiveLocation,
  watchLiveLocation,
} from '../services/locationService';
import { loadFromStorage, saveToStorage } from '../services/storageService';

const STORAGE_KEY = 'truffista_state_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface PersistedSlice {
  theme: 'dark' | 'light';
  role: UserRole;
  restaurants: Restaurant[];
  dishes: Dish[];
  reviews: Review[];
  orders: Order[];
  deliveryPartners: DeliveryPartner[];
  returnTickets: ReturnConnectTicket[];
  cart: CartItem[];
  appliedCoupon: string;
  addresses: SavedAddress[];
  favourites: string[];
  notifications: NotificationItem[];
  promo: PromoCampaign;
  apiKeys: ApiIntegrationsConfig;
  profile: UserProfile;
  radius: RadiusOption;
  location: GeoLocationState;
}

function getInitialState(): PersistedSlice {
  const defaults: PersistedSlice = {
    theme: 'dark',
    role: 'customer',
    restaurants: SEED_RESTAURANTS,
    dishes: SEED_DISHES,
    reviews: SEED_REVIEWS,
    orders: SEED_ORDERS,
    deliveryPartners: SEED_DELIVERY_PARTNERS,
    returnTickets: SEED_RETURN_CONNECT,
    cart: [{ dishId: 'dish-md-malgudi', quantity: 1 }],
    appliedCoupon: '',
    addresses: SEED_ADDRESSES,
    favourites: ['dish-md-malgudi', 'dish-bc-saffron', 'dish-mp-forno'],
    notifications: SEED_NOTIFICATIONS,
    promo: SEED_PROMO,
    apiKeys: {
      pexelsApiKey: '',
      zegoAppId: '',
      zegoServerSecret: '',
    },
    profile: SEED_PROFILE,
    radius: 3000,
    location: DEFAULT_LOCATION,
  };
  const savedLocation = loadSavedLocation();
  const saved = loadFromStorage<Partial<PersistedSlice>>(STORAGE_KEY, {});

  // Migrate away any stale non-food demo media URLs from prior sessions
  const sanitizedReviews = Array.isArray(saved.reviews)
    ? saved.reviews.map((rev) => {
        const url = rev.mediaUrl || '';
        const isLegacyNonFood =
          url.includes('flower.mp4') ||
          url.includes('mov_bbb.mp4') ||
          url.includes('sintel/trailer.mp4') ||
          url.includes('t-rex-roar.mp3') ||
          url.includes('SoundHelix');
        if (isLegacyNonFood) {
          const freshSeed = SEED_REVIEWS.find((s) => s.id === rev.id);
          return freshSeed ? { ...freshSeed, helpfulCount: rev.helpfulCount } : { ...rev, mediaUrl: undefined };
        }
        return rev;
      })
    : SEED_REVIEWS;

  return {
    ...defaults,
    ...saved,
    reviews: sanitizedReviews,
    location: savedLocation || saved.location || DEFAULT_LOCATION,
    apiKeys: { ...defaults.apiKeys, ...(saved.apiKeys || {}) },
    profile: { ...defaults.profile, ...(saved.profile || {}) },
    promo: { ...defaults.promo, ...(saved.promo || {}) },
  };
}

interface AppContextValue {
  // Navigation & UI
  page: AppPage;
  navigate: (page: AppPage, opts?: { restaurantId?: string; dishId?: string; ticketId?: string }) => void;
  selectedRestaurantId: string;
  selectedDishId: string;
  selectedTicketId: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  craveDishFilter: string;
  setCraveDishFilter: (d: string) => void;
  timePeriod: TimePeriod;
  setTimePeriod: (t: TimePeriod) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Location
  location: GeoLocationState;
  locationLoading: boolean;
  radius: RadiusOption;
  setRadius: (r: RadiusOption) => void;
  refreshLocation: (silent?: boolean) => Promise<void>;
  setManualLocality: (preset: LocalityPreset) => void;
  getRestaurantCoords: (restaurant: Restaurant) => { lat: number; lng: number };
  getRestaurantDistanceKm: (restaurant: Restaurant) => number;

  // Catalog & Favourites
  restaurants: Restaurant[];
  dishes: Dish[];
  reviews: Review[];
  deliveryPartners: DeliveryPartner[];
  favourites: string[];
  toggleFavourite: (dishId: string) => void;
  toggleDishAvailability: (dishId: string) => void;
  updateDishPrice: (dishId: string, price: number) => void;
  addNewDish: (dish: Omit<Dish, 'id' | 'rating' | 'reviewCount' | 'activity'>) => void;

  // Cart & Promo
  cart: CartItem[];
  addToCart: (dishId: string, qty?: number) => void;
  updateCartQty: (dishId: string, delta: number) => void;
  removeFromCart: (dishId: string) => void;
  clearCart: () => void;
  cartCount: number;
  appliedCoupon: string;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  cartPricing: {
    subtotal: number;
    discount: number;
    taxes: number;
    deliveryFee: number;
    total: number;
    couponValid: boolean;
    couponNote: string;
  };
  promo: PromoCampaign;
  updatePromo: (patch: Partial<PromoCampaign>) => void;

  // Orders
  orders: Order[];
  placeOrder: (address: string, paymentMethod: 'Card' | 'UPI' | 'COD') => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  // Reviews (FoodLens)
  addReview: (payload: {
    orderId?: string;
    dishId: string;
    restaurantId: string;
    ratings: ParameterRatings;
    text: string;
    mediaType: 'none' | 'video' | 'audio';
    mediaSource?: 'upload' | 'pexels' | 'food-reel' | 'voice-script';
    mediaUrl?: string;
    mediaBlobId?: string;
    mediaThumbnail?: string;
    mediaDurationSec?: number;
    mediaFileName?: string;
    foodMomentTag?: FoodMomentTag;
    mediaConfirmedFood?: boolean;
    externalVideoLink?: string;
    verifiedPurchase: boolean;
  }) => void;
  markReviewHelpful: (reviewId: string) => void;
  reportReview: (reviewId: string, reason: string) => void;
  moderateReview: (reviewId: string, status: 'approved' | 'hidden') => void;

  // Return Connect (Trackvora)
  returnTickets: ReturnConnectTicket[];
  createReturnTicket: (payload: {
    orderId: string;
    category: ReturnConnectCategory;
    description: string;
    photoUrl?: string;
  }) => ReturnConnectTicket | null;
  sendReturnMessage: (ticketId: string, senderRole: 'customer' | 'delivery', text: string, imageUrl?: string) => void;
  updateReturnStatus: (ticketId: string, status: ReturnConnectStatus, note?: string) => void;
  logReturnCall: (ticketId: string, type: 'voice' | 'video', durationSec: number, mode: 'zegocloud' | 'local-preview') => void;
  reportReturnAbuse: (ticketId: string) => void;

  // Addresses, Notifications, Profile, API keys
  addresses: SavedAddress[];
  addAddress: (label: string, line: string, landmark: string) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  apiKeys: ApiIntegrationsConfig;
  updateApiKeys: (patch: Partial<ApiIntegrationsConfig>) => void;
  resetDemoData: () => void;

  // Rating Modal global control
  ratingTarget: { dishId: string; restaurantId: string; orderId?: string } | null;
  openRatingModal: (target: { dishId: string; restaurantId: string; orderId?: string }) => void;
  closeRatingModal: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [init] = useState<PersistedSlice>(getInitialState);

  const [theme, setTheme] = useState<'dark' | 'light'>(init.theme);
  const [role, setRoleState] = useState<UserRole>(init.role);
  const [page, setPage] = useState<AppPage>('home');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>(SEED_RESTAURANTS[0].id);
  const [selectedDishId, setSelectedDishId] = useState<string>(SEED_DISHES[0].id);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(init.returnTickets[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [craveDishFilter, setCraveDishFilter] = useState<string>('masala-dosa');
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('today');
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [location, setLocation] = useState<GeoLocationState>(init.location);
  const [locationLoading, setLocationLoading] = useState(false);
  const [radius, setRadius] = useState<RadiusOption>(init.radius);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(init.restaurants);
  const [dishes, setDishes] = useState<Dish[]>(init.dishes);
  const [reviews, setReviews] = useState<Review[]>(init.reviews);
  const [orders, setOrders] = useState<Order[]>(init.orders);
  const [deliveryPartners] = useState<DeliveryPartner[]>(init.deliveryPartners);
  const [returnTickets, setReturnTickets] = useState<ReturnConnectTicket[]>(init.returnTickets);
  const [cart, setCart] = useState<CartItem[]>(init.cart);
  const [appliedCoupon, setAppliedCoupon] = useState<string>(init.appliedCoupon);
  const [addresses, setAddresses] = useState<SavedAddress[]>(init.addresses);
  const [favourites, setFavourites] = useState<string[]>(init.favourites);
  const [notifications, setNotifications] = useState<NotificationItem[]>(init.notifications);
  const [promo, setPromo] = useState<PromoCampaign>(init.promo);
  const [apiKeys, setApiKeys] = useState<ApiIntegrationsConfig>(init.apiKeys);
  const [profile, setProfile] = useState<UserProfile>(init.profile);
  const [ratingTarget, setRatingTarget] = useState<{ dishId: string; restaurantId: string; orderId?: string } | null>(null);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Persist to localStorage
  useEffect(() => {
    const snapshot: PersistedSlice = {
      theme,
      role,
      restaurants,
      dishes,
      reviews,
      orders,
      deliveryPartners,
      returnTickets,
      cart,
      appliedCoupon,
      addresses,
      favourites,
      notifications,
      promo,
      apiKeys,
      profile,
      radius,
      location,
    };
    saveToStorage(STORAGE_KEY, snapshot);
  }, [
    theme,
    role,
    restaurants,
    dishes,
    reviews,
    orders,
    deliveryPartners,
    returnTickets,
    cart,
    appliedCoupon,
    addresses,
    favourites,
    notifications,
    promo,
    apiKeys,
    profile,
    radius,
    location,
  ]);

  const refreshLocation = useCallback(
    async (silent = false) => {
      setLocationLoading(true);
      try {
        const live = await requestLiveLocation();
        setLocation(live);
        persistLocation(live);
        if (!silent) {
          pushToast(`Live GPS locked: ${live.locality}${live.city ? `, ${live.city}` : ''}`, 'success');
        }
      } catch {
        setLocation((prev) => {
          // Keep last real GPS location if one exists; otherwise silently fall back to Bengaluru pin
          const hasSavedGps = prev.source === 'gps';
          const fallback: GeoLocationState = hasSavedGps
            ? { ...prev, permission: 'denied', lastUpdated: new Date().toISOString() }
            : { ...DEFAULT_LOCATION, permission: 'denied', lastUpdated: new Date().toISOString() };
          persistLocation(fallback);
          return fallback;
        });
        if (!silent) {
          pushToast('Browser location blocked — showing approximate pin. Enable location and retry.', 'warning');
        }
      } finally {
        setLocationLoading(false);
      }
    },
    [pushToast]
  );

  // Automatic continuous GPS watchPosition (never requires an API key)
  useEffect(() => {
    if (!profile.autoDetectGps) return;
    if (location.source === 'manual') return;

    const stopWatch = watchLiveLocation(
      (fix) => {
        setLocation(fix);
        setLocationLoading(false);
      },
      () => {
        setLocation((prev) => {
          if (prev.source === 'gps') {
            const updated = { ...prev, permission: 'denied' as const };
            persistLocation(updated);
            return updated;
          }
          const fallback: GeoLocationState = {
            ...DEFAULT_LOCATION,
            permission: 'denied',
            lastUpdated: new Date().toISOString(),
          };
          persistLocation(fallback);
          return fallback;
        });
        setLocationLoading(false);
      }
    );

    return stopWatch;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.autoDetectGps, location.source === 'manual']);

  const setManualLocality = useCallback(
    (preset: LocalityPreset) => {
      const manual: GeoLocationState = {
        lat: preset.lat,
        lng: preset.lng,
        accuracy: null,
        locality: preset.name,
        city: preset.city,
        permission: 'manual',
        lastUpdated: new Date().toISOString(),
        source: 'manual',
      };
      persistLocation(manual);
      setLocation(manual);
      pushToast(`Map centered on ${preset.name}, ${preset.city}`, 'success');
    },
    [pushToast]
  );

  const getRestaurantCoords = useCallback(
    (restaurant: Restaurant) =>
      applyOffsetCoords(location.lat, location.lng, restaurant.offsetLatKm, restaurant.offsetLngKm),
    [location.lat, location.lng]
  );

  const getRestaurantDistanceKm = useCallback(
    (restaurant: Restaurant) => {
      const coords = getRestaurantCoords(restaurant);
      return calculateDistanceKm(location.lat, location.lng, coords.lat, coords.lng);
    },
    [location.lat, location.lng, getRestaurantCoords]
  );

  const navigate = useCallback(
    (nextPage: AppPage, opts?: { restaurantId?: string; dishId?: string; ticketId?: string }) => {
      if (opts?.restaurantId) setSelectedRestaurantId(opts.restaurantId);
      if (opts?.dishId) setSelectedDishId(opts.dishId);
      if (opts?.ticketId) setSelectedTicketId(opts.ticketId);
      setPage(nextPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setRole = useCallback(
    (nextRole: UserRole) => {
      setRoleState(nextRole);
      if (nextRole === 'admin') navigate('admin');
      else if (nextRole === 'restaurant') navigate('restaurant-dashboard');
      else if (nextRole === 'delivery') navigate('delivery-dashboard');
      else navigate('home');
      pushToast(`Switched workspace to ${nextRole === 'delivery' ? 'Delivery Partner' : nextRole.charAt(0).toUpperCase() + nextRole.slice(1)}`, 'info');
    },
    [navigate, pushToast]
  );

  const toggleFavourite = useCallback(
    (dishId: string) => {
      setFavourites((prev) => {
        const exists = prev.includes(dishId);
        pushToast(exists ? 'Removed from favourites' : 'Saved to favourites', 'info');
        return exists ? prev.filter((id) => id !== dishId) : [...prev, dishId];
      });
    },
    [pushToast]
  );

  const toggleDishAvailability = useCallback((dishId: string) => {
    setDishes((prev) =>
      prev.map((d) => (d.id === dishId ? { ...d, isAvailable: !d.isAvailable } : d))
    );
  }, []);

  const updateDishPrice = useCallback((dishId: string, price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    setDishes((prev) => prev.map((d) => (d.id === dishId ? { ...d, price: Math.round(price) } : d)));
  }, []);

  const addNewDish = useCallback(
    (dish: Omit<Dish, 'id' | 'rating' | 'reviewCount' | 'activity'>) => {
      const id = `dish-custom-${Date.now()}`;
      const newDish: Dish = {
        ...dish,
        id,
        rating: 4.6,
        reviewCount: 0,
        activity: {
          ordersLast60m: 0,
          ordersToday: 0,
          ordersLast7d: 0,
          uniqueCustomers7d: 0,
          repeatOrderPct: 0,
          dailyTrend7d: [0, 0, 0, 0, 0, 0, 0],
        },
      };
      setDishes((prev) => [newDish, ...prev]);
      pushToast(`Added "${dish.name}" to menu`, 'success');
    },
    [pushToast]
  );

  // Cart & Coupon
  const addToCart = useCallback(
    (dishId: string, qty = 1) => {
      const dish = dishes.find((d) => d.id === dishId);
      if (!dish || !dish.isAvailable) {
        pushToast('This dish is currently unavailable', 'warning');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.dishId === dishId);
        if (existing) {
          return prev.map((i) => (i.dishId === dishId ? { ...i, quantity: i.quantity + qty } : i));
        }
        return [...prev, { dishId, quantity: qty }];
      });
      pushToast(`Added ${dish.name} to cart`, 'success');
    },
    [dishes, pushToast]
  );

  const updateCartQty = useCallback((dishId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.dishId === dishId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((dishId: string) => {
    setCart((prev) => prev.filter((i) => i.dishId !== dishId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon('');
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const cartPricing = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => {
      const d = dishes.find((x) => x.id === item.dishId);
      return sum + (d ? d.price * item.quantity : 0);
    }, 0);

    let discount = 0;
    let couponValid = false;
    let couponNote = '';

    if (appliedCoupon) {
      if (appliedCoupon.toUpperCase() === promo.code.toUpperCase()) {
        if (!promo.active) {
          couponNote = `${promo.code} campaign is currently paused by admin.`;
        } else if (subtotal < promo.minOrder) {
          couponNote = `Add ₹${promo.minOrder - subtotal} more to unlock ${promo.code}.`;
        } else {
          discount = Math.min(Math.round((subtotal * promo.discountPct) / 100), promo.maxDiscount);
          couponValid = true;
          couponNote = `${promo.code} applied · ${promo.discountPct}% off (capped at ₹${promo.maxDiscount})`;
        }
      } else {
        couponNote = `Invalid promo code "${appliedCoupon}".`;
      }
    }

    const discountedSub = Math.max(0, subtotal - discount);
    const taxes = subtotal > 0 ? Math.round(discountedSub * 0.05) : 0;
    const deliveryFee = subtotal === 0 ? 0 : subtotal >= 500 ? 0 : 35;
    const total = discountedSub + taxes + deliveryFee;

    return { subtotal, discount, taxes, deliveryFee, total, couponValid, couponNote };
  }, [cart, dishes, appliedCoupon, promo]);

  const applyCoupon = useCallback(
    (code: string) => {
      const cleaned = code.trim().toUpperCase();
      if (!cleaned) return { ok: false, message: 'Enter a promo code.' };
      if (cleaned !== promo.code.toUpperCase()) {
        return { ok: false, message: `Code "${cleaned}" not recognized. Try ${promo.code}.` };
      }
      if (!promo.active) {
        return { ok: false, message: `${promo.code} is currently paused.` };
      }
      setAppliedCoupon(cleaned);
      pushToast(`Coupon ${cleaned} applied`, 'success');
      return { ok: true, message: `${cleaned} applied to cart.` };
    },
    [promo, pushToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon('');
  }, []);

  const updatePromo = useCallback(
    (patch: Partial<PromoCampaign>) => {
      setPromo((prev) => ({ ...prev, ...patch }));
      pushToast('Promo campaign settings saved', 'success');
    },
    [pushToast]
  );

  const placeOrder = useCallback(
    (address: string, paymentMethod: 'Card' | 'UPI' | 'COD') => {
      if (cart.length === 0) return null;
      const items = cart
        .map((c) => {
          const d = dishes.find((x) => x.id === c.dishId);
          if (!d) return null;
          const r = restaurants.find((x) => x.id === d.restaurantId);
          return {
            dishId: d.id,
            dishName: d.name,
            restaurantId: d.restaurantId,
            restaurantName: r?.name || 'Local Kitchen',
            price: d.price,
            quantity: c.quantity,
            image: d.image,
          };
        })
        .filter(Boolean) as Order['items'];

      if (items.length === 0) return null;

      const primaryRest = items[0];
      const onlinePartners = deliveryPartners.filter((p) => p.isOnline);
      const assignedPartner =
        onlinePartners[orders.length % onlinePartners.length] || deliveryPartners[0];

      const order: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `TRF-${Math.floor(2100 + Math.random() * 8800)}`,
        restaurantId: primaryRest.restaurantId,
        restaurantName: primaryRest.restaurantName,
        items,
        subtotal: cartPricing.subtotal,
        discount: cartPricing.discount,
        couponCode: cartPricing.couponValid ? appliedCoupon : undefined,
        taxes: cartPricing.taxes,
        deliveryFee: cartPricing.deliveryFee,
        total: cartPricing.total,
        address,
        paymentMethod,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        estimatedMinutes: 24,
        deliveryPartnerId: assignedPartner.id,
        hasBeenRated: false,
      };

      setOrders((prev) => [order, ...prev]);

      // Increment local activity counters (live session evidence)
      const orderedDishIds = new Map(items.map((i) => [i.dishId, i.quantity]));
      setDishes((prev) =>
        prev.map((d) => {
          const q = orderedDishIds.get(d.id);
          if (!q) return d;
          const trend = [...d.activity.dailyTrend7d];
          trend[trend.length - 1] = (trend[trend.length - 1] || 0) + q;
          return {
            ...d,
            activity: {
              ...d.activity,
              ordersLast60m: d.activity.ordersLast60m + q,
              ordersToday: d.activity.ordersToday + q,
              ordersLast7d: d.activity.ordersLast7d + q,
              uniqueCustomers7d: d.activity.uniqueCustomers7d + 1,
              dailyTrend7d: trend,
            },
          };
        })
      );

      setRestaurants((prev) =>
        prev.map((r) => {
          if (r.id !== primaryRest.restaurantId) return r;
          const trend = [...r.activity.dailyTrend7d];
          trend[trend.length - 1] = (trend[trend.length - 1] || 0) + 1;
          return {
            ...r,
            activity: {
              ...r.activity,
              ordersLast60m: r.activity.ordersLast60m + 1,
              ordersToday: r.activity.ordersToday + 1,
              ordersLast7d: r.activity.ordersLast7d + 1,
              uniqueCustomers7d: r.activity.uniqueCustomers7d + 1,
              dailyTrend7d: trend,
            },
          };
        })
      );

      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title: `Order ${order.orderNumber} confirmed`,
          body: `${assignedPartner.name} assigned from ${order.restaurantName}.`,
          timestamp: new Date().toISOString(),
          read: false,
          targetPage: 'orders',
        },
        ...prev,
      ]);

      clearCart();
      pushToast(`Order ${order.orderNumber} placed!`, 'success');
      return order;
    },
    [cart, dishes, restaurants, deliveryPartners, orders.length, cartPricing, appliedCoupon, clearCart, pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                deliveredAt: status === 'delivered' ? new Date().toISOString() : o.deliveredAt,
              }
            : o
        )
      );
      if (status === 'delivered') {
        const order = orders.find((o) => o.id === orderId);
        if (order) {
          setNotifications((prev) => [
            {
              id: `n-del-${Date.now()}`,
              title: `${order.orderNumber} marked delivered`,
              body: 'Rate on FoodLens or open Return Connect if you need to reach your partner.',
              timestamp: new Date().toISOString(),
              read: false,
              targetPage: 'orders',
            },
            ...prev,
          ]);
        }
        pushToast('Order delivered! FoodLens Rating & Return Connect unlocked.', 'success');
      } else {
        pushToast(`Order updated to ${status.replace(/_/g, ' ')}`, 'info');
      }
    },
    [orders, pushToast]
  );

  // Reviews
  const addReview = useCallback(
    (payload: {
      orderId?: string;
      dishId: string;
      restaurantId: string;
      ratings: ParameterRatings;
      text: string;
      mediaType: 'none' | 'video' | 'audio';
      mediaSource?: 'upload' | 'pexels' | 'food-reel' | 'voice-script';
      mediaUrl?: string;
      mediaBlobId?: string;
      mediaThumbnail?: string;
      mediaDurationSec?: number;
      mediaFileName?: string;
      foodMomentTag?: FoodMomentTag;
      mediaConfirmedFood?: boolean;
      externalVideoLink?: string;
      verifiedPurchase: boolean;
    }) => {
      const { taste, quantity, freshness, packaging } = payload.ratings;
      const overallFoodScore = Number(((taste + quantity + freshness + packaging) / 4).toFixed(2));
      const initials = profile.name
        .split(' ')
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      const review: Review = {
        id: `rev-${Date.now()}`,
        orderId: payload.orderId,
        dishId: payload.dishId,
        restaurantId: payload.restaurantId,
        authorName: profile.name,
        authorInitials: initials || 'TR',
        createdAt: new Date().toISOString(),
        verifiedPurchase: payload.verifiedPurchase,
        isDemo: false,
        ratings: payload.ratings,
        overallFoodScore,
        text: payload.text.trim(),
        mediaType: payload.mediaType,
        mediaSource: payload.mediaSource,
        mediaUrl: payload.mediaBlobId ? undefined : payload.mediaUrl,
        mediaBlobId: payload.mediaBlobId,
        mediaThumbnail: payload.mediaThumbnail,
        mediaDurationSec: payload.mediaDurationSec,
        mediaFileName: payload.mediaFileName,
        foodMomentTag: payload.foodMomentTag,
        mediaConfirmedFood: payload.mediaConfirmedFood,
        externalVideoLink: payload.externalVideoLink,
        helpfulCount: 0,
        moderationStatus: 'approved',
      };

      setReviews((prev) => [review, ...prev]);

      // Update dish rating count & average
      setDishes((prev) =>
        prev.map((d) => {
          if (d.id !== payload.dishId) return d;
          const totalCount = d.reviewCount + 1;
          const nextAvg = (d.rating * d.reviewCount + overallFoodScore) / totalCount;
          return { ...d, rating: Number(nextAvg.toFixed(1)), reviewCount: totalCount };
        })
      );

      // Update restaurant parameter averages slightly
      setRestaurants((prev) =>
        prev.map((r) => {
          if (r.id !== payload.restaurantId) return r;
          const totalCount = r.reviewCount + 1;
          const nextAvg = (r.rating * r.reviewCount + overallFoodScore) / totalCount;
          return {
            ...r,
            rating: Number(nextAvg.toFixed(1)),
            reviewCount: totalCount,
            parameterAverages: {
              taste: Number(((r.parameterAverages.taste * 10 + taste) / 11).toFixed(1)),
              quantity: Number(((r.parameterAverages.quantity * 10 + quantity) / 11).toFixed(1)),
              freshness: Number(((r.parameterAverages.freshness * 10 + freshness) / 11).toFixed(1)),
              packaging: Number(((r.parameterAverages.packaging * 10 + packaging) / 11).toFixed(1)),
              delivery: Number(((r.parameterAverages.delivery * 10 + payload.ratings.delivery) / 11).toFixed(1)),
            },
          };
        })
      );

      if (payload.orderId) {
        setOrders((prev) =>
          prev.map((o) => (o.id === payload.orderId ? { ...o, hasBeenRated: true } : o))
        );
      }

      pushToast(`FoodLens review published (${overallFoodScore.toFixed(1)}/5 food score)`, 'success');
    },
    [profile.name, pushToast]
  );

  const markReviewHelpful = useCallback((reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
  }, []);

  const reportReview = useCallback(
    (reviewId: string, reason: string) => {
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, reported: true, reportReason: reason, moderationStatus: 'flagged' }
            : r
        )
      );
      pushToast('Review reported and queued for Admin moderation.', 'warning');
    },
    [pushToast]
  );

  const moderateReview = useCallback(
    (reviewId: string, status: 'approved' | 'hidden') => {
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, moderationStatus: status, reported: status === 'approved' ? false : r.reported }
            : r
        )
      );
      pushToast(`Review marked as ${status}`, 'info');
    },
    [pushToast]
  );

  // Return Connect
  const createReturnTicket = useCallback(
    (payload: {
      orderId: string;
      category: ReturnConnectCategory;
      description: string;
      photoUrl?: string;
    }) => {
      const order = orders.find((o) => o.id === payload.orderId);
      if (!order) return null;
      const partner = deliveryPartners.find((p) => p.id === order.deliveryPartnerId) || deliveryPartners[0];
      const now = new Date();
      const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const id = `rc-${Date.now()}`;

      const ticket: ReturnConnectTicket = {
        id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        restaurantName: order.restaurantName,
        deliveryPartnerId: partner.id,
        deliveryPartnerName: partner.name,
        category: payload.category,
        description: payload.description.trim(),
        photoUrl: payload.photoUrl,
        status: 'Partner Notified',
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        messages: [
          {
            id: `m-sys-${Date.now()}`,
            senderRole: 'system',
            senderName: 'Trackvora',
            text: `Ticket linked strictly to original assigned delivery partner ${partner.name} (${partner.maskedId}). No personal phone numbers shared.`,
            timestamp: now.toISOString(),
          },
          {
            id: `m-cust-${Date.now() + 1}`,
            senderRole: 'customer',
            senderName: 'You',
            text: payload.description.trim(),
            imageUrl: payload.photoUrl,
            timestamp: now.toISOString(),
          },
        ],
        callLog: [],
      };

      setReturnTickets((prev) => [ticket, ...prev]);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, returnConnectId: id } : o))
      );
      setSelectedTicketId(id);
      setNotifications((prev) => [
        {
          id: `n-rc-${Date.now()}`,
          title: `Return Connect opened for ${order.orderNumber}`,
          body: `${partner.name} notified regarding ${payload.category}.`,
          timestamp: now.toISOString(),
          read: false,
          targetPage: 'return-connect',
          targetId: id,
        },
        ...prev,
      ]);
      pushToast(`Return Connect opened with ${partner.name}`, 'success');
      return ticket;
    },
    [orders, deliveryPartners, pushToast]
  );

  const sendReturnMessage = useCallback(
    (ticketId: string, senderRole: 'customer' | 'delivery', text: string, imageUrl?: string) => {
      if (!text.trim() && !imageUrl) return;
      setReturnTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const msg: ReturnConnectMessage = {
            id: `msg-${Date.now()}`,
            senderRole,
            senderName: senderRole === 'customer' ? 'You' : t.deliveryPartnerName,
            text: text.trim(),
            imageUrl,
            timestamp: new Date().toISOString(),
          };
          const nextStatus: ReturnConnectStatus =
            senderRole === 'delivery' &&
            (t.status === 'Submitted' || t.status === 'Partner Notified' || t.status === 'Awaiting Response' || t.status === 'Accepted')
              ? 'Communication Active'
              : t.status;
          return { ...t, status: nextStatus, messages: [...t.messages, msg] };
        })
      );
    },
    []
  );

  const updateReturnStatus = useCallback(
    (ticketId: string, status: ReturnConnectStatus, note?: string) => {
      setReturnTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const sysMsg: ReturnConnectMessage = {
            id: `sys-${Date.now()}`,
            senderRole: 'system',
            senderName: 'Trackvora',
            text: note || `Request status updated to ${status}.`,
            timestamp: new Date().toISOString(),
          };
          return {
            ...t,
            status,
            escalatedReason: status === 'Escalated' ? note : t.escalatedReason,
            messages: [...t.messages, sysMsg],
          };
        })
      );
      pushToast(`Ticket status: ${status}`, 'info');
    },
    [pushToast]
  );

  const logReturnCall = useCallback(
    (ticketId: string, type: 'voice' | 'video', durationSec: number, mode: 'zegocloud' | 'local-preview') => {
      setReturnTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const callEntry = {
            id: `call-${Date.now()}`,
            type,
            durationSec,
            startedAt: new Date().toISOString(),
            mode,
          };
          const sysMsg: ReturnConnectMessage = {
            id: `sys-call-${Date.now()}`,
            senderRole: 'system',
            senderName: 'Trackvora',
            text: `${type === 'video' ? 'Video' : 'Voice'} call ended · ${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, '0')} (${mode === 'zegocloud' ? 'ZegoCloud' : 'Local Preview Fallback'})`,
            timestamp: new Date().toISOString(),
          };
          const nextStatus: ReturnConnectStatus =
            t.status === 'Accepted' || t.status === 'Partner Notified' || t.status === 'Awaiting Response'
              ? 'Communication Active'
              : t.status;
          return {
            ...t,
            status: nextStatus,
            callLog: [callEntry, ...t.callLog],
            messages: [...t.messages, sysMsg],
          };
        })
      );
    },
    []
  );

  const reportReturnAbuse = useCallback(
    (ticketId: string) => {
      setReturnTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                abuseReported: true,
                status: 'Escalated',
                escalatedReason: 'Safety / abuse report raised by user',
                messages: [
                  ...t.messages,
                  {
                    id: `sys-ab-${Date.now()}`,
                    senderRole: 'system',
                    senderName: 'Trackvora Safety',
                    text: 'Report logged and escalated to TRUFFISTA Trust & Safety Admin.',
                    timestamp: new Date().toISOString(),
                  },
                ],
              }
            : t
        )
      );
      pushToast('Report escalated to TRUFFISTA Support.', 'warning');
    },
    [pushToast]
  );

  // Addresses & Notifications
  const addAddress = useCallback(
    (label: string, line: string, landmark: string) => {
      const id = `addr-${Date.now()}`;
      setAddresses((prev) => [...prev, { id, label, line, landmark, isDefault: prev.length === 0 }]);
      pushToast('Address saved', 'success');
    },
    [pushToast]
  );

  const removeAddress = useCallback((id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const setDefaultAddress = useCallback((id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      pushToast('Profile settings saved', 'success');
    },
    [pushToast]
  );

  const updateApiKeys = useCallback(
    (patch: Partial<ApiIntegrationsConfig>) => {
      setApiKeys((prev) => ({ ...prev, ...patch }));
      pushToast('API integration settings saved to browser storage', 'success');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setRestaurants(SEED_RESTAURANTS);
    setDishes(SEED_DISHES);
    setReviews(SEED_REVIEWS);
    setOrders(SEED_ORDERS);
    setReturnTickets(SEED_RETURN_CONNECT);
    setCart([{ dishId: 'dish-md-malgudi', quantity: 1 }]);
    setAppliedCoupon('');
    setAddresses(SEED_ADDRESSES);
    setNotifications(SEED_NOTIFICATIONS);
    setPromo(SEED_PROMO);
    setProfile(SEED_PROFILE);
    pushToast('Demo dataset restored to initial defaults', 'info');
  }, [pushToast]);

  const value: AppContextValue = {
    page,
    navigate,
    selectedRestaurantId,
    selectedDishId,
    selectedTicketId,
    searchQuery,
    setSearchQuery,
    craveDishFilter,
    setCraveDishFilter,
    timePeriod,
    setTimePeriod,
    cartOpen,
    setCartOpen,
    theme,
    toggleTheme,
    role,
    setRole,
    toasts,
    pushToast,
    dismissToast,
    location,
    locationLoading,
    radius,
    setRadius,
    refreshLocation,
    setManualLocality,
    getRestaurantCoords,
    getRestaurantDistanceKm,
    restaurants,
    dishes,
    reviews,
    deliveryPartners,
    favourites,
    toggleFavourite,
    toggleDishAvailability,
    updateDishPrice,
    addNewDish,
    cart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartCount,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    cartPricing,
    promo,
    updatePromo,
    orders,
    placeOrder,
    updateOrderStatus,
    addReview,
    markReviewHelpful,
    reportReview,
    moderateReview,
    returnTickets,
    createReturnTicket,
    sendReturnMessage,
    updateReturnStatus,
    logReturnCall,
    reportReturnAbuse,
    addresses,
    addAddress,
    removeAddress,
    setDefaultAddress,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    profile,
    updateProfile,
    apiKeys,
    updateApiKeys,
    resetDemoData,
    ratingTarget,
    openRatingModal: (t) => setRatingTarget(t),
    closeRatingModal: () => setRatingTarget(null),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
