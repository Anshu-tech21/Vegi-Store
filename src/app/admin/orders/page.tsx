
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  Package,
  Phone,
  MapPin,
  Calendar,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type OrderItem = {
  id: string;
  vegetable_name: string;
  price_per_kg: number;
  weight_grams: number;
  quantity: number;
  line_total: number;
};

type Order = {
  id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  total_amount: number;
  status: string;
  created_at: string;
  order_items: OrderItem[];
};

const statuses = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function getStatusStyle(status: string) {
  switch (status) {
    case "confirmed":
      return "bg-blue-100 text-blue-800";
    case "preparing":
      return "bg-yellow-100 text-yellow-800";
    case "out_for_delivery":
      return "bg-purple-100 text-purple-800";
    case "delivered":
      return "bg-green-100 text-green-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-200 text-gray-800";
  }
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/admin/login");
        return;
      }

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError || !isAdmin) {
        router.replace("/admin/login");
        return;
      }

      const { data, error: ordersError } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      setOrders((data ?? []) as Order[]);
    } catch (err) {
      console.error("Orders loading error:", err);
      setError("Unable to load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [supabase, router]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrderStatus = async (
    orderId: string,
    newStatus: string
  ) => {
    setUpdatingId(orderId);
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId);

      if (updateError) throw updateError;

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );
    } catch (err) {
      console.error("Status update error:", err);
      setError("Unable to update order status. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <button
              onClick={() => router.push("/admin/dashboard")}
              className="flex items-center gap-2 text-gray-700 font-semibold hover:text-green-700 mb-4"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <h1 className="text-3xl font-bold text-gray-950">
              Customer Orders
            </h1>

            <p className="text-gray-700 font-medium mt-1">
              View and manage incoming vegetable orders.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white font-semibold px-5 py-3 rounded-lg disabled:opacity-60"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Orders
          </button>
        </div>

        {/* Order Count */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
          <p className="text-sm font-semibold text-gray-600">
            Total Orders
          </p>
          <p className="text-3xl font-bold text-gray-950 mt-1">
            {orders.length}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg mb-5 font-medium">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center items-center py-20 gap-3 text-gray-800 font-semibold">
            <Loader2 className="animate-spin" />
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Package size={45} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-xl font-bold text-gray-950">
              No orders yet
            </h2>
            <p className="text-gray-700 mt-2">
              Customer orders will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <section
                key={order.id}
                className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
              >
                {/* Order Header */}
                <div className="p-5 border-b border-gray-200">
                  <div className="flex flex-wrap justify-between items-start gap-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-600">
                        Order ID
                      </p>
                      <p className="text-sm font-bold text-gray-950 break-all mt-1">
                        {order.id}
                      </p>

                      <p className="flex items-center gap-2 text-sm text-gray-700 font-medium mt-3">
                        <Calendar size={16} />
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-600">
                        Total Amount
                      </p>
                      <p className="text-2xl font-bold text-green-800 mt-1">
                        ₹{Number(order.total_amount).toFixed(2)}
                      </p>

                      <span
                        className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${getStatusStyle(
                          order.status
                        )}`}
                      >
                        {statusLabels[order.status] ?? order.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
                      Customer Details
                    </p>

                    <p className="font-bold text-gray-950">
                      {order.customer_name}
                    </p>

                    <p className="flex items-center gap-2 text-gray-800 font-medium mt-2">
                      <Phone size={16} />
                      {order.customer_phone}
                    </p>

                    <p className="flex items-start gap-2 text-gray-800 font-medium mt-2">
                      <MapPin size={16} className="shrink-0 mt-1" />
                      {order.delivery_address}
                    </p>
                  </div>

                  {/* Status Update */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
                      Update Order Status
                    </label>

                    <div className="relative">
                      <select
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value)
                        }
                        className="w-full appearance-none border border-gray-300 rounded-lg px-4 py-3 pr-10 text-gray-950 font-semibold bg-white outline-none focus:ring-2 focus:ring-green-600 disabled:opacity-60"
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {statusLabels[status]}
                          </option>
                        ))}
                      </select>

                      <ChevronDown
                        size={18}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-700 pointer-events-none"
                      />
                    </div>

                    {updatingId === order.id && (
                      <p className="text-sm text-gray-600 mt-2 flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin" />
                        Updating status...
                      </p>
                    )}
                  </div>
                </div>

                {/* Order Items */}
                <div className="px-5 pb-5">
                  <button
                    onClick={() =>
                      setExpandedId(
                        expandedId === order.id ? null : order.id
                      )
                    }
                    className="text-green-800 font-bold text-sm hover:underline"
                  >
                    {expandedId === order.id
                      ? "Hide Order Items"
                      : "View Order Items"}
                  </button>

                  {expandedId === order.id && (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="bg-gray-100 text-gray-800">
                            <th className="p-3 font-bold">Vegetable</th>
                            <th className="p-3 font-bold">Weight</th>
                            <th className="p-3 font-bold">Quantity</th>
                            <th className="p-3 font-bold">Price/kg</th>
                            <th className="p-3 font-bold text-right">
                              Amount
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {order.order_items?.map((item) => (
                            <tr
                              key={item.id}
                              className="border-b border-gray-200 text-gray-900"
                            >
                              <td className="p-3 font-semibold">
                                {item.vegetable_name}
                              </td>
                              <td className="p-3">
                                {item.weight_grams >= 1000
                                  ? `${item.weight_grams / 1000} kg`
                                  : `${item.weight_grams} g`}
                              </td>
                              <td className="p-3">{item.quantity}</td>
                              <td className="p-3">
                                ₹{Number(item.price_per_kg).toFixed(2)}
                              </td>
                              <td className="p-3 text-right font-bold">
                                ₹{Number(item.line_total).toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
