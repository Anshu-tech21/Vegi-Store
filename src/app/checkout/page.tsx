
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type CartItem = {
  id: string;
  name: string;
  weight: number;
  quantity: number;
  price: number;
};

export default function CheckoutPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("vegetable-cart");

      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);

        if (Array.isArray(parsedCart)) {
          setCart(parsedCart);
        }
      }
    } catch {
      setError("Unable to load your cart. Please return and try again.");
    }
  }, []);

  const totalAmount = cart.reduce(
    (sum, item) =>
      sum + (item.price * item.weight * item.quantity) / 1000,
    0
  );

  const handlePlaceOrder = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (!customerName.trim() || !deliveryAddress.trim()) {
      setError("Please complete all delivery details.");
      return;
    }

    const phone = customerPhone.replace(/\D/g, "");

    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);

    try {
      const items = cart.map((item) => ({
        id: item.id,
        weight_grams: item.weight,
        quantity: item.quantity,
      }));

      const { data, error: orderError } = await supabase.rpc(
        "place_order",
        {
          p_customer_name: customerName.trim(),
          p_customer_phone: phone,
          p_delivery_address: deliveryAddress.trim(),
          p_items: items,
        }
      );

      if (orderError) {
        throw orderError;
      }

      if (!data) {
        throw new Error(
          "Order could not be created. Please try again."
        );
      }

      const orderId = String(data);

      // Save order details temporarily for the success page
      const orderDetails = {
        orderId,
        customerName: customerName.trim(),
        customerPhone: phone,
        deliveryAddress: deliveryAddress.trim(),
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          weight: item.weight,
          quantity: item.quantity,
          price: item.price,
          lineTotal:
            (item.price * item.weight * item.quantity) / 1000,
        })),
        estimatedTotal: totalAmount,
        placedAt: new Date().toISOString(),
      };

      // Save order details for the success page
const orderDetailsJSON = JSON.stringify(orderDetails);

sessionStorage.setItem("latest-placed-order", orderDetailsJSON);
localStorage.setItem("latest-placed-order", orderDetailsJSON);

// Save tracking information
const trackingDetailsJSON = JSON.stringify({
  orderId,
  phone,
});

sessionStorage.setItem("order-tracking-session", trackingDetailsJSON);
localStorage.setItem("order-tracking-session", trackingDetailsJSON);

      // Open success page
      router.replace(
        `/order-success?id=${encodeURIComponent(orderId)}`
      );

    } catch (err) {
      console.error("Order placement error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-3xl mx-auto">

        <button
          type="button"
          onClick={() => router.push("/")}
          className="flex items-center gap-2 text-gray-800 font-semibold hover:text-green-700 mb-6"
        >
          <ArrowLeft size={18} />
          Back to shopping
        </button>

        <h1 className="text-3xl font-bold text-gray-950 mb-2">
          Checkout
        </h1>

        <p className="text-gray-700 font-medium mb-8">
          Enter your details to place your vegetable order.
        </p>

        <form
          onSubmit={handlePlaceOrder}
          className="space-y-6"
        >

          {/* Delivery Details */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-950 mb-5">
              Delivery Details
            </h2>

            <div className="space-y-4">

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Full Name
                </label>

                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full border border-gray-300 rounded-lg p-3 text-gray-950 font-medium placeholder:text-gray-500 bg-white outline-none focus:ring-2 focus:ring-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Mobile Number
                </label>

                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  placeholder="Enter 10-digit mobile number"
                  className="w-full border border-gray-300 rounded-lg p-3 text-gray-950 font-medium placeholder:text-gray-500 bg-white outline-none focus:ring-2 focus:ring-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Delivery Address
                </label>

                <textarea
                  required
                  rows={4}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House number, street, area, landmark..."
                  className="w-full border border-gray-300 rounded-lg p-3 text-gray-950 font-medium placeholder:text-gray-500 bg-white outline-none focus:ring-2 focus:ring-green-600 resize-none"
                />
              </div>

            </div>
          </section>

          {/* Order Summary */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">

            <div className="flex items-center gap-2 mb-5">
              <ShoppingBag className="text-green-700" size={23} />

              <h2 className="text-xl font-bold text-gray-950">
                Order Summary
              </h2>
            </div>

            {cart.length === 0 ? (
              <p className="text-gray-700 font-medium">
                Your cart is empty. Please add vegetables first.
              </p>
            ) : (
              <div className="space-y-4">

                {cart.map((item, index) => {
                  const lineTotal =
                    (item.price * item.weight * item.quantity) / 1000;

                  return (
                    <div
                      key={`${item.id}-${item.weight}-${index}`}
                      className="flex justify-between gap-4 border-b border-gray-200 pb-3"
                    >
                      <div>
                        <p className="font-semibold text-gray-950">
                          {item.name}
                        </p>

                        <p className="text-sm text-gray-700 font-medium mt-1">
                          {item.weight} g × {item.quantity}
                        </p>
                      </div>

                      <p className="font-bold text-gray-950">
                        ₹{lineTotal.toFixed(2)}
                      </p>
                    </div>
                  );
                })}

                <div className="flex justify-between text-lg font-bold pt-2">
                  <span className="text-gray-950">
                    Total Amount
                  </span>

                  <span className="text-green-800">
                    ₹{totalAmount.toFixed(2)}
                  </span>
                </div>

                <p className="text-xs text-gray-500">
                  Final amount is calculated and validated by the server.
                </p>

              </div>
            )}
          </section>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg text-sm font-medium">
              {error}
            </div>
          )}

          {/* Place Order */}
          <button
            type="submit"
            disabled={loading || cart.length === 0}
            className="w-full bg-green-700 hover:bg-green-800 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Placing Order...
              </>
            ) : (
              `Place Order · ₹${totalAmount.toFixed(2)}`
            )}
          </button>

        </form>
      </div>
    </main>
  );
}
