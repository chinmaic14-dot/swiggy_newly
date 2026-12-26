export type UserRole = 'customer' | 'restaurant' | 'delivery' | 'admin';

export type AppPage =
  | 'home'
  | 'explore'
  | 'craveiq'
  | 'restaurants'
  | 'restaurant-detail'
  | 'dish-detail'
  | 'orders'
  | 'foodlens'
  | 'return-connect'
  | 'profile'
  | 'admin'
  | 'restaurant-dashboard'
  | 'delivery-dashboard';

export type CuisineCategory =
  | 'South Indian'
  | 'North Indian'
  | 'Chinese'
  | 'Italian'
  | 'Fast Food'
  | 'Desserts'
  | 'Healthy Food'
  | 'Beverages';

export type RadiusOption = 100 | 500 | 1000 | 3000 | 5000;

export type TimePeriod = '60m' | 'today' | '7d';

export interface GeoLocationState {
  lat: number;
  lng: number;
  accuracy: number | null;
  locality: string;
  city: string;
  permission: 'pending' | 'granted' | 'denied' | 'manual';
  lastUpdated: string;
  source: 'gps' | 'manual' | 'default';
}

export interface ActivityMetrics {
  ordersLast60m: number;
  ordersToday: number;
  ordersLast7d: number;
  uniqueCustomers7d: number;
  repeatOrderPct: number;
  dailyTrend7d: number[];
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: CuisineCategory;
  secondaryCuisines: CuisineCategory[];
  tagline: string;
  description: string;
  address: string;
  neighborhood: string;
  /** Offset in kilometers from user live location for real local plotting */
  offsetLatKm: number;
  offsetLngKm: number;
  rating: number;
  reviewCount: number;
  deliveryMinutes: string;
  priceTier: '$' | '$$' | '$$$';
  isOpen: boolean;
  isHiddenGem?: boolean;
  activeOffer?: string;
  coverImage: string;
  galleryImages: string[];
  activity: ActivityMetrics;
  parameterAverages: {
    taste: number;
    quantity: number;
    freshness: number;
    packaging: number;
    delivery: number;
  };
}

export interface Dish {
  id: string;
  restaurantId: string;
  name: string;
  canonicalKey: string; // Used by CraveIQ for exact dish-specific comparison
  cuisine: CuisineCategory;
  description: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  image: string;
  rating: number;
  reviewCount: number;
  tags: string[];
  prepMinutes: number;
  calories?: number;
  isHiddenGem?: boolean;
  isRecentlyDiscovered?: boolean;
  isRecommended?: boolean;
  activity: ActivityMetrics;
}

export interface ParameterRatings {
  taste: number;
  quantity: number;
  freshness: number;
  packaging: number;
  delivery: number;
}

export type MediaType = 'none' | 'video' | 'audio';

export type FoodMomentTag =
  | 'First Bite'
  | 'Plating'
  | 'Spice Check'
  | 'Portion Size'
  | 'Packaging';

export interface Review {
  id: string;
  orderId?: string;
  dishId: string;
  restaurantId: string;
  authorName: string;
  authorInitials: string;
  createdAt: string;
  verifiedPurchase: boolean;
  isDemo?: boolean;
  ratings: ParameterRatings;
  overallFoodScore: number; // strictly (taste + quantity + freshness + packaging) / 4
  text: string;
  mediaType: MediaType;
  mediaSource?: 'upload' | 'pexels' | 'food-reel' | 'voice-script';
  mediaUrl?: string;
  mediaBlobId?: string; // IndexedDB key for persistent user uploads/recordings
  mediaThumbnail?: string;
  mediaDurationSec?: number;
  mediaFileName?: string;
  foodMomentTag?: FoodMomentTag;
  mediaConfirmedFood?: boolean;
  externalVideoLink?: string;
  helpfulCount: number;
  reported?: boolean;
  reportReason?: string;
  moderationStatus: 'approved' | 'flagged' | 'hidden';
}

export interface DeliveryPartner {
  id: string;
  name: string;
  initials: string;
  vehicle: string;
  rating: number;
  completedDeliveries: number;
  onTimeRate: number;
  isOnline: boolean;
  maskedId: string; // Privacy-safe handle (no personal phone numbers)
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  dishId: string;
  dishName: string;
  restaurantId: string;
  restaurantName: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  taxes: number;
  deliveryFee: number;
  total: number;
  address: string;
  paymentMethod: 'Card' | 'UPI' | 'COD';
  status: OrderStatus;
  createdAt: string;
  deliveredAt?: string;
  estimatedMinutes: number;
  deliveryPartnerId: string;
  hasBeenRated?: boolean;
  returnConnectId?: string;
  isDemo?: boolean;
}

export type ReturnConnectCategory =
  | 'Lost keys / personal belongings'
  | 'Forgotten item'
  | 'Missing package'
  | 'Delivery clarification'
  | 'Other';

export type ReturnConnectStatus =
  | 'Submitted'
  | 'Partner Notified'
  | 'Awaiting Response'
  | 'Accepted'
  | 'Communication Active'
  | 'Resolved'
  | 'Declined'
  | 'Escalated'
  | 'Expired';

export interface ReturnConnectMessage {
  id: string;
  senderRole: 'customer' | 'delivery' | 'system';
  senderName: string;
  text: string;
  imageUrl?: string;
  timestamp: string;
}

export interface ReturnConnectTicket {
  id: string;
  orderId: string;
  orderNumber: string;
  restaurantName: string;
  deliveryPartnerId: string;
  deliveryPartnerName: string;
  category: ReturnConnectCategory;
  description: string;
  photoUrl?: string;
  status: ReturnConnectStatus;
  createdAt: string;
  expiresAt: string;
  escalatedReason?: string;
  abuseReported?: boolean;
  messages: ReturnConnectMessage[];
  callLog: {
    id: string;
    type: 'voice' | 'video';
    durationSec: number;
    startedAt: string;
    mode: 'zegocloud' | 'local-preview';
  }[];
  isDemo?: boolean;
}

export interface SavedAddress {
  id: string;
  label: string;
  line: string;
  landmark: string;
  isDefault: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetPage?: AppPage;
  targetId?: string;
}

export interface PromoCampaign {
  code: string;
  discountPct: number;
  minOrder: number;
  maxDiscount: number;
  active: boolean;
  headline: string;
}

export interface ApiIntegrationsConfig {
  pexelsApiKey: string;
  zegoAppId: string;
  zegoServerSecret: string;
}

export interface CartItem {
  dishId: string;
  quantity: number;
}

export interface UserProfile {
  name: string;
  email: string;
  neighborhood: string;
  dietaryPreference: 'All' | 'Vegetarian' | 'Non-Vegetarian';
  autoDetectGps: boolean;
  notifyOrderUpdates: boolean;
  notifyReturnConnect: boolean;
}
