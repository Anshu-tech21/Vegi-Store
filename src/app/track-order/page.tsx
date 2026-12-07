
"use client";

import { useState } from "react";
import {
  Search,
  Package,
  Phone,
  Calendar,
  Loader2,
  CheckCircle2,
  Circle,
  Truck,
  Leaf,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type OrderItem = {
  vegetable_name: string;
  weight_grams: number;
  quantity: number;
  line_total: number;
};

type TrackedOrder = {
  id: string;
  customer_name: string;
  total_amount: number;
  status: string;
  created_at: string;
  items: OrderItem[];
};

const steps = [
  { key: "pending", label: "Order Placed", description: "We received your order." },
  { key: "confirmed", label: "Confirmed", description: "Your order has been confirmed." },
  { key: "preparing", label: "Preparing", description: "Your vegetables are being prepared." },
  { key: "out_for_delivery", label: "Out for Delivery", description: "Your order is on its way." },
  { key: "delivered", label: "Delivered", description: "Your order has been delivered." },
];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClient();

  const trackOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setOrder(null);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "track_customer_order",
        {
          p_order_id: orderId.trim(),
          p_customer_phone: phone.trim(),
        }
      );

      if (rpcError) throw rpcError;

      if (!data) {
        setError("No order found. Please check your Order ID and mobile number.");
        return;
      }

      setOrder(data as TrackedOrder);
    } catch (err) {
      console.error("Order tracking error:", err);
      setError("Unable to track your order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const currentStep = steps.findIndex((step) => step.key === order?.status);
  const isCancelled = order?.status === "cancelled";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-3xl mx-auto">

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-gray-700 font-semibold hover:text-green-700 mb-7"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center bg-green-100 text-green-700 rounded-full p-4 mb-4">
            <Leaf size={32} />
          </div>

          <h1 className="text-3xl font-bold text-gray-950">
            Track Your Order
          </h1>

          <p className="text-gray-600 mt-2">
            Enter your Order ID and registered mobile number.
          </p>
        </div>

        {/* Search Form */}
        <form
          onSubmit={trackOrder}
          className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-5"
        >
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              Order ID
            </label>
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Enter your order ID"
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-950 outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              Registered Mobile Number
            </label>
            <div className="relative">
              <Phone
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your mobile number"
                required
                className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-3 text-gray-950 outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !orderId.trim() || !phone.trim()}
            className="w-full flex justify-center items-center gap-2 bg-green-700 hover:bg-green-800 text-white font-bold py-3 rounded-lg disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={19} className="animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search size={19} />
                Track Order
              </>
            )}
          </button>
        </form>

        {/* Order Result */}
        {order && (
          <section className="mt-7 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">

            <div className="p-6 border-b border-gray-200">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-500 font-semibold">
                    Order ID
                  </p>
                  <p className="text-sm font-bold text-gray-950 break-all mt-1">
                    {order.id}
                  </p>
                </div>

                <span className={`h-fit px-3 py-1 rounded-full text-sm font-bold ${
                  isCancelled
                    ? "bg-red-100 text-red-700"
                    : order.status === "delivered"
                    ? "bg-green-100 text-green-700"
                    : "bg-blue-100 text-blue-700"
                }`}>
                  {statusLabels[order.status] ?? order.status}
                </span>
              </div>

              <p className="flex items-center gap-2 text-sm text-gray-600 mt-4">
                <Calendar size={16} />
                {formatDate(order.created_at)}
              </p>

              <p className="font-bold text-gray-950 mt-3">
                Hello, {order.customer_name}!
              </p>
            </div>

            {/* Progress */}
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-950 mb-6">
                Order Status
              </h2>

              {isCancelled ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-800">
                  <p className="font-bold">Order Cancelled</p>
                  <p className="text-sm mt-1">
                    Please contact the shop if you need assistance.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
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
                            <Circle
                              size={25}
                              className="text-gray-300"
                            />
                          )}

                          {index !== steps.length - 1 && (
                            <div className={`w-0.5 h-9 ${
                              currentStep > index
                                ? "bg-green-500"
                                : "bg-gray-200"
                            }`} />
                          )}
                        </div>

                        <div className="pb-3">
                          <p className={`font-bold ${
                            active ? "text-green-800" : completed ? "text-gray-950" : "text-gray-400"
                          }`}>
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
              )}
            </div>

            {/* Items */}
            <div className="border-t border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-950 mb-4">
                Your Order Items
              </h2>

              <div className="space-y-4">
                {order.items?.map((item, index) => (
                  <div
                    key={index}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-gray-900">
                        {item.vegetable_name}
                      </p>
                      <p className="text-gray-500 mt-1">
                        {item.weight_grams >= 1000
                          ? `${item.weight_grams / 1000} kg`
                          : `${item.weight_grams} g`}
                        {" "}× {item.quantity}
                      </p>
                    </div>

                    <p className="font-bold text-gray-900">
                      ₹{Number(item.line_total).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between border-t border-gray-200 mt-5 pt-4">
                <p className="font-bold text-gray-950">Total Amount</p>
                <p className="text-xl font-bold text-green-800">
                  ₹{Number(order.total_amount).toFixed(2)}
                </p>
              </div>
            </div>
          </section>
        )}

        <p className="text-center text-sm text-gray-500 mt-8">
          Thank you for shopping with Suresh Vegetable!
        </p>
      </div>
    </main>
  );
}
