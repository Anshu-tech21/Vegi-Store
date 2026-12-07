
"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  CheckCircle,
  CheckCircle2,
  Circle,
  Home,
  ShoppingBag,
  MapPin,
  Phone,
  Calendar,
  Loader2,
  Package,
} from "lucide-react";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";

type PlacedItem = {
  id: string;
  name: string;
  weight: number;
  quantity: number;
  price: number;
  lineTotal: number;
};

type PlacedOrder = {
  orderId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  items: PlacedItem[];
  estimatedTotal: number;
  placedAt: string;
};

type TrackedOrder = {
  id: string;
  customer_name: string;
  total_amount: number;
  status: string;
  created_at: string;
  items: {
    vegetable_name: string;
    weight_grams: number;
    quantity: number;
    line_total: number;
  }[];
};

const steps = [
  {
    key: "pending",
    label: "Order Placed",
    description: "We have received your order.",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    description: "Your order has been confirmed.",
  },
  {
    key: "preparing",
    label: "Preparing",
    description: "Your vegetables are being prepared.",
  },
  {
    key: "out_for_delivery",
    label: "Out for Delivery",
    description: "Your order is on its way.",
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Your order has been delivered.",
  },
];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function formatWeight(weight: number) {
  return weight >= 1000
    ? `${weight / 1000} kg`
    : `${weight} g`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = searchParams.get("id");

  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(true);
  const [trackingError, setTrackingError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadOrder = async () => {
      if (!orderId) {
        setTrackingLoading(false);
        return;
      }

      try {
        const savedOrder =
  sessionStorage.getItem("latest-placed-order") ||
  localStorage.getItem("latest-placed-order");

const trackingSession =
  sessionStorage.getItem("order-tracking-session") ||
  localStorage.getItem("order-tracking-session");
        let parsedOrder: PlacedOrder | null = null;

        if (savedOrder) {
          const parsed = JSON.parse(savedOrder) as PlacedOrder;

          if (String(parsed.orderId).trim() === String(orderId).trim()) {
            parsedOrder = parsed;
            if (isMounted) setPlacedOrder(parsed);
          }
        }

        if (trackingSession) {
          const tracking = JSON.parse(trackingSession);

          if (tracking.orderId === orderId && tracking.phone) {
            const supabase = createClient();

            const { data, error } = await supabase.rpc(
              "track_customer_order",
              {
                p_order_id: orderId,
                p_customer_phone: tracking.phone,
              }
            );

            if (error) throw error;

            if (data && isMounted) {
              setTrackedOrder(data as TrackedOrder);
            } else if (isMounted) {
              setTrackingError("Order tracking information is not available yet.");
            }
          } else if (isMounted) {
            setTrackingError("Tracking information is unavailable in this session.");
          }
        } else if (isMounted) {
          setTrackingError("Tracking information is unavailable in this session.");
        }

        if (!parsedOrder && isMounted) {
          setTrackingError(
            "Your order was placed, but its saved details are unavailable in this browser session."
          );
        }
      } catch (error) {
        console.error("Order loading error:", error);

        if (isMounted) {
          setTrackingError(
            "Your order was placed successfully, but tracking could not be loaded. Please try again later."
          );
        }
      } finally {
        if (isMounted) setTrackingLoading(false);
      }
    };

    loadOrder();

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  const currentStatus = trackedOrder?.status ?? "pending";

  const currentStep = steps.findIndex(
    (step) => step.key === currentStatus
  );

  const isCancelled = currentStatus === "cancelled";

  const displayItems = trackedOrder?.items?.length
    ? trackedOrder.items.map((item) => ({
        name: item.vegetable_name,
        weight: item.weight_grams,
        quantity: item.quantity,
        lineTotal: Number(item.line_total),
      }))
    : placedOrder?.items?.map((item) => ({
        name: item.name,
        weight: item.weight,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      })) ?? [];

  const totalAmount = trackedOrder
    ? Number(trackedOrder.total_amount)
    : Number(placedOrder?.estimatedTotal ?? 0);

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* ORIGINAL SUCCESS MESSAGE */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">

          <div className="flex justify-center mb-5">
            <CheckCircle size={75} className="text-green-600" />
          </div>

          <h1 className="text-3xl font-bold text-gray-950 mb-3">
            Order Placed Successfully!
          </h1>

          <p className="text-gray-700 font-medium mb-6">
            Thank you for shopping with Suresh Vegetable.
            Your order has been received successfully.
          </p>

          {orderId && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
              <p className="text-sm font-semibold text-gray-700 mb-1">
                Your Order ID
              </p>

              <p className="text-sm font-bold text-green-800 break-all">
                {orderId}
              </p>
            </div>
          )}

          <p className="text-sm text-gray-700">
            Your order is currently being reviewed. We will contact you
            regarding confirmation and delivery.
          </p>
        </div>

        {/* CUSTOMER AND ORDER DETAILS */}
        {placedOrder && (
          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">

            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-950 flex items-center gap-2">
                <ShoppingBag className="text-green-700" size={22} />
                Order Details
              </h2>

              <div className="mt-5 space-y-4">

                <div>
                  <p className="text-sm text-gray-500">Customer Name</p>
                  <p className="font-bold text-gray-950 mt-1">
                    {placedOrder.customerName}
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <Phone size={18} className="text-green-700 mt-1" />
                  <div>
                    <p className="text-sm text-gray-500">Mobile Number</p>
                    <p className="font-semibold text-gray-950">
                      {placedOrder.customerPhone}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin size={18} className="text-green-700 mt-1" />
                  <div>
                    <p className="text-sm text-gray-500">Delivery Address</p>
                    <p className="font-semibold text-gray-950">
                      {placedOrder.deliveryAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar size={18} className="text-green-700 mt-1" />
                  <div>
                    <p className="text-sm text-gray-500">Order Date</p>
                    <p className="font-semibold text-gray-950">
                      {formatDate(placedOrder.placedAt)}
                    </p>
                  </div>
                </div>

              </div>
            </div>

            {/* ITEMS */}
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-950 mb-5 flex items-center gap-2">
                <Package size={21} className="text-green-700" />
                Your Ordered Vegetables
              </h2>

              {displayItems.length > 0 ? (
                <div className="space-y-4">
                  {displayItems.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-start gap-3"
                    >
                      <div>
                        <p className="font-bold text-gray-950">
                          {item.name}
                        </p>

                        <p className="text-sm text-gray-500 mt-1">
                          {formatWeight(item.weight)} × {item.quantity}
                        </p>
                      </div>

                      <p className="font-bold text-gray-950 whitespace-nowrap">
                        ₹{Number(item.lineTotal).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Order item details are unavailable in this browser session.
                </p>
              )}

              <div className="flex justify-between items-center border-t border-gray-200 mt-6 pt-5">
                <p className="font-bold text-gray-950">
                  Total Amount
                </p>

                <p className="text-xl font-bold text-green-800">
                  ₹{totalAmount.toFixed(2)}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* TRACKING PROGRESS */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">

          <h2 className="text-xl font-bold text-gray-950 mb-2">
            Track Your Order
          </h2>

          <p className="text-sm text-gray-500 mb-6">
            Follow your order status from placement to delivery.
          </p>

          {trackingLoading ? (
            <div className="flex items-center justify-center gap-3 py-8 text-gray-600">
              <Loader2 size={22} className="animate-spin text-green-700" />
              Loading your order tracking...
            </div>
          ) : trackingError && !trackedOrder ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-800">
              {trackingError}
            </div>
          ) : isCancelled ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-800">
              <p className="font-bold">Order Cancelled</p>
              <p className="text-sm mt-1">
                Please contact the shop if you need assistance.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                    currentStatus === "delivered"
                      ? "bg-green-100 text-green-800"
                      : "bg-blue-100 text-blue-800"
                  }`}
                >
                  {statusLabels[currentStatus] ?? currentStatus}
                </span>
              </div>

              <div className="space-y-5">
                {steps.map((step, index) => {
                  const completed = currentStep >= index;
                  const active = currentStep === index;

                  return (
                    <div key={step.key} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        {completed ? (
                          <CheckCircle2
                            size={25}
                            className="text-green-600"
                          />
                        ) : (
                          <Circle size={25} className="text-gray-300" />
                        )}

                        {index !== steps.length - 1 && (
                          <div
                            className={`w-0.5 h-8 ${
                              currentStep > index
                                ? "bg-green-500"
                                : "bg-gray-200"
                            }`}
                          />
                        )}
                      </div>

                      <div className="pb-2">
                        <p
                          className={`font-bold ${
                            active
                              ? "text-green-800"
                              : completed
                              ? "text-gray-950"
                              : "text-gray-400"
                          }`}
                        >
                          {step.label}
                          {active && " (Current)"}
                        </p>

                        <p className="text-sm text-gray-500 mt-1">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {trackedOrder && (
            <p className="text-xs text-gray-500 mt-5">
              Last checked: {formatDate(new Date().toISOString())}
            </p>
          )}
        </section>

        {/* CONTINUE SHOPPING */}
        <button
          onClick={() => router.push("/")}
          className="w-full bg-green-700 hover:bg-green-800 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
        >
          <Home size={19} />
          Continue Shopping
        </button>

        <p className="text-center text-sm text-gray-500">
          Thank you for shopping with Suresh Vegetable!
        </p>

      </div>
    </main>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-gray-800 font-semibold">
          Loading order confirmation...
        </div>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
