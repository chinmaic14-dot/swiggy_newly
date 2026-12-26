import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodImage } from './FoodImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    dishes,
    restaurants,
    updateCartQty,
    removeFromCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    cartPricing,
    promo,
    addresses,
    placeOrder,
    navigate,
  } = useApp();

  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [selectedAddress, setSelectedAddress] = useState(
    addresses.find((a) => a.isDefault)?.line || addresses[0]?.line || ''
  );
  const [paymentMethod, setPaymentMethod] = useState<'Card' | 'UPI' | 'COD'>('UPI');
  const [confirmedOrderNum, setConfirmedOrderNum] = useState('');

  if (!cartOpen) return null;

  const handleClose = () => {
    setCartOpen(false);
    if (step === 'confirmed') setStep('cart');
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponMsg(res.message);
    if (res.ok) setCouponInput('');
  };

  const handleConfirmOrder = () => {
    const addr = selectedAddress || addresses[0]?.line || 'Current GPS Address';
    const order = placeOrder(addr, paymentMethod);
    if (order) {
      setConfirmedOrderNum(order.orderNumber);
      setStep('confirmed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={handleClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 w-full max-w-md bg-[#FAF7F2] dark:bg-[#121214] border-l border-[#EAE5DC] dark:border-[#F5F2EB]/12 h-full flex flex-col shadow-2xl"
        aria-label="Shopping Cart"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAE5DC] dark:border-[#F5F2EB]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#E86A50]" />
            <h2 className="font-display text-xl font-semibold">
              {step === 'cart' ? 'Your Bag' : step === 'checkout' ? 'Checkout' : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart"
            className="p-2 rounded-lg hover:bg-[#EAE5DC] dark:hover:bg-[#1C1C20] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'confirmed' ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#4FB286] mx-auto" />
              <h3 className="font-display text-2xl font-semibold">Order {confirmedOrderNum} confirmed</h3>
              <p className="text-sm text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 max-w-xs mx-auto">
                Your kitchen has accepted the order and an original delivery partner has been assigned for live Trackvora tracking.
              </p>
              <div className="pt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate('orders');
                  }}
                  className="w-full py-3 rounded-lg bg-[#E86A50] text-white text-sm font-medium hover:bg-[#d85c43] transition-colors cursor-pointer"
                >
                  Track Live Order
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-sm font-medium cursor-pointer"
                >
                  Continue Exploring
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 opacity-30 mx-auto" />
              <p className="font-display text-lg font-medium">Your bag is empty</p>
              <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60">
                Explore neighborhood bestsellers and add dishes to test checkout.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate('explore');
                }}
                className="mt-2 px-4 py-2 rounded-lg bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] text-xs font-medium cursor-pointer"
              >
                Explore Food
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-5">
              {/* Items */}
              <div className="divide-y divide-[#EAE5DC] dark:divide-[#F5F2EB]/10">
                {cart.map((item) => {
                  const dish = dishes.find((d) => d.id === item.dishId);
                  if (!dish) return null;
                  const rest = restaurants.find((r) => r.id === dish.restaurantId);
                  return (
                    <div key={item.dishId} className="py-3.5 first:pt-0 flex gap-3.5">
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0">
                        <FoodImage src={dish.image} alt={dish.name} aspectClass="aspect-square" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{dish.name}</p>
                            <p className="text-xs text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 truncate">
                              {rest?.name}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(dish.id)}
                            aria-label="Remove item"
                            className="p-1 text-[#1A1A1D]/45 dark:text-[#F5F2EB]/45 hover:text-[#E86A50] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between mt-2.5">
                          <div className="inline-flex items-center border border-[#EAE5DC] dark:border-[#F5F2EB]/15 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateCartQty(dish.id, -1)}
                              className="p-1.5 hover:bg-[#EAE5DC] dark:hover:bg-[#1C1C20] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 text-xs font-mono tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(dish.id, 1)}
                              className="p-1.5 hover:bg-[#EAE5DC] dark:hover:bg-[#1C1C20] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-semibold tabular-nums">
                            ₹{dish.price * item.quantity}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupon box */}
              <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1C1C20] border border-[#EAE5DC] dark:border-[#F5F2EB]/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Tag className="w-3.5 h-3.5 text-[#E86A50]" />
                    Promo Code
                  </span>
                  {promo.active && !appliedCoupon && (
                    <button
                      type="button"
                      onClick={() => applyCoupon(promo.code)}
                      className="text-[#E86A50] font-medium hover:underline cursor-pointer"
                    >
                      Apply {promo.code}
                    </button>
                  )}
                </div>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between text-xs bg-[#4FB286]/10 text-[#4FB286] px-3 py-2 rounded-lg">
                    <span className="truncate font-medium">{cartPricing.couponNote}</span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="ml-2 underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={`Try ${promo.code}`}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#121214] border border-[#EAE5DC] dark:border-[#F5F2EB]/12 text-xs uppercase outline-none focus:border-[#E86A50]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A1A1D] text-[#FAF7F2] dark:bg-[#F5F2EB] dark:text-[#121214] cursor-pointer"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponMsg && !appliedCoupon && (
                  <p className="text-[11px] text-[#E86A50]">{couponMsg}</p>
                )}
                <p className="text-[11px] text-[#1A1A1D]/55 dark:text-[#F5F2EB]/55">
                  Min order ₹{promo.minOrder} · Max discount ₹{promo.maxDiscount}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Address Selection */}
              <div>
                <h3 className="text-xs font-semibold text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mb-2.5">
                  Delivery Address
                </h3>
                <div className="space-y-2">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddress(addr.line)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selectedAddress === addr.line
                          ? 'border-[#E86A50] bg-[#E86A50]/6'
                          : 'border-[#EAE5DC] dark:border-[#F5F2EB]/12 bg-[#FFFFFF] dark:bg-[#1C1C20]'
                      }`}
                    >
                      <p className="text-xs font-semibold">{addr.label}</p>
                      <p className="text-xs text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70 mt-0.5">{addr.line}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <h3 className="text-xs font-semibold text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65 mb-2.5">
                  Payment Method (Test Mode)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'Card', 'COD'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        paymentMethod === m
                          ? 'border-[#E86A50] bg-[#E86A50]/10 text-[#E86A50]'
                          : 'border-[#EAE5DC] dark:border-[#F5F2EB]/12 bg-[#FFFFFF] dark:bg-[#1C1C20]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {paymentMethod === 'COD' && (
                  <p className="text-[11px] text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 mt-2">
                    Cash on Delivery available · Free delivery on orders above ₹500.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && step !== 'confirmed' && (
          <div className="px-6 py-4 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 bg-[#FFFFFF] dark:bg-[#1C1C20] space-y-3">
            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70">
                <span>Subtotal</span>
                <span className="font-mono">₹{cartPricing.subtotal}</span>
              </div>
              {cartPricing.discount > 0 && (
                <div className="flex justify-between text-[#4FB286] font-medium">
                  <span>Discount ({appliedCoupon})</span>
                  <span className="font-mono">−₹{cartPricing.discount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70">
                <span>Taxes (5%)</span>
                <span className="font-mono">₹{cartPricing.taxes}</span>
              </div>
              <div className="flex justify-between text-[#1A1A1D]/70 dark:text-[#F5F2EB]/70">
                <span>Delivery fee</span>
                <span className="font-mono">
                  {cartPricing.deliveryFee === 0 ? 'Free' : `₹${cartPricing.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10">
                <span>Total</span>
                <span className="font-mono">₹{cartPricing.total}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-lg bg-[#E86A50] text-white text-sm font-medium hover:bg-[#d85c43] transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-lg border border-[#EAE5DC] dark:border-[#F5F2EB]/15 text-xs font-medium cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmOrder}
                  className="flex-1 py-3 rounded-lg bg-[#E86A50] text-white text-sm font-medium hover:bg-[#d85c43] transition-colors cursor-pointer"
                >
                  Place Order · ₹{cartPricing.total}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
