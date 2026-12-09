
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Leaf,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type Vegetable = {
  id: string;
  name: string;
  description: string | null;
  price_per_kg: number;
  stock_grams: number;
  image_path: string | null;
  is_available: boolean;
};

type CartItem = {
  id: string;
  name: string;
  weight: number;
  quantity: number;
  price: number;
};

const weights = [
  { label: "250 g", value: 250 },
  { label: "500 g", value: 500 },
  { label: "1 kg", value: 1000 },
  { label: "2 kg", value: 2000 },
];

export default function Home() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [vegetables, setVegetables] = useState<Vegetable[]>([]);
  const [selectedWeights, setSelectedWeights] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadVegetables = useCallback(async () => {
    setError("");

    const { data, error } = await supabase
      .from("vegetables")
      .select("*")
      .eq("is_available", true)
      .order("created_at", { ascending: false });

    if (error) {
      setError("Unable to load vegetables. Please try again.");
      console.error("Vegetable loading error:", error);
    } else {
      setVegetables(data ?? []);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadVegetables();
  }, [loadVegetables]);

  // Restore cart from localStorage

// Restore cart from localStorage
useEffect(() => {
  try {
    const savedCart = localStorage.getItem("vegetable-cart");

    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  } catch (error) {
    console.error("Unable to restore cart:", error);
  }
}, []);

// Save cart after restoration
const [cartLoaded, setCartLoaded] = useState(false);

useEffect(() => {
  try {
    const savedCart = localStorage.getItem("vegetable-cart");

    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  } catch (error) {
    console.error("Unable to restore cart:", error);
  } finally {
    setCartLoaded(true);
  }
}, []);

useEffect(() => {
  if (!cartLoaded) return;

  localStorage.setItem("vegetable-cart", JSON.stringify(cart));
}, [cart, cartLoaded]);


  function getImageUrl(path: string | null) {
    if (!path) return null;

    return supabase.storage
      .from("vegetable-images")
      .getPublicUrl(path).data.publicUrl;
  }

  
const addToCart = (vegetable: Vegetable) => {
  const weight = selectedWeights[vegetable.id] || 500;

  // Calculate total weight of this vegetable already in cart
  const existingWeight = cart
    .filter((item) => item.id === vegetable.id)
    .reduce((sum, item) => sum + item.weight * item.quantity, 0);

  const requestedWeight = existingWeight + weight;

  if (requestedWeight > vegetable.stock_grams) {
    const remaining = Math.max(
      0,
      vegetable.stock_grams - existingWeight
    );

    alert(
      `Stock limit reached! Only ${(remaining / 1000).toFixed(2)} kg remaining for ${vegetable.name}.`
    );
    return;
  }

  setCart((previous) => {
    const existing = previous.find(
      (item) => item.id === vegetable.id && item.weight === weight
    );

    if (existing) {
      return previous.map((item) =>
        item.id === vegetable.id && item.weight === weight
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    }

    return [
      ...previous,
      {
        id: vegetable.id,
        name: vegetable.name,
        weight,
        quantity: 1,
        price: Number(vegetable.price_per_kg),
      },
    ];
  });
};


  
const updateQuantity = (
  id: string,
  weight: number,
  change: number
) => {
  if (change > 0) {
    const vegetable = vegetables.find((item) => item.id === id);

    if (!vegetable) return;

    const existingWeight = cart
      .filter((item) => item.id === id)
      .reduce((sum, item) => sum + item.weight * item.quantity, 0);

    if (existingWeight + weight > vegetable.stock_grams) {
      alert(
        `Sorry! Only ${(vegetable.stock_grams / 1000).toFixed(2)} kg is available for ${vegetable.name}.`
      );
      return;
    }
  }

  setCart((previous) =>
    previous
      .map((item) =>
        item.id === id && item.weight === weight
          ? { ...item, quantity: item.quantity + change }
          : item
      )
      .filter((item) => item.quantity > 0)
  );
};


  const removeItem = (id: string, weight: number) => {
    setCart((previous) =>
      previous.filter(
        (item) => !(item.id === id && item.weight === weight)
      )
    );
  };

  const total = cart.reduce(
    (sum, item) =>
      sum + (item.price * item.weight / 1000) * item.quantity,
    0
  );

  const filteredVegetables = vegetables.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#f7faf5] text-gray-800">

      {/* Header */}
      <header className="bg-green-800 text-white sticky top-0 z-20 shadow-md">
        <div className="max-w-7xl mx-auto px-5 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Leaf size={30} />
            <h1 className="text-xl md:text-2xl font-bold">
              Suresh Vegetable
            </h1>
          </div>

          <a href="#cart" className="relative flex items-center gap-2">
            <ShoppingCart size={25} />
            <span className="hidden sm:inline">My Cart</span>
            <span className="bg-yellow-400 text-green-950 rounded-full px-2 text-sm font-bold">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-5 py-12">
        <div className="rounded-3xl bg-green-100 p-8 md:p-14">
          <p className="text-green-700 font-semibold mb-3">
            FRESHNESS EVERY DAY
          </p>

          <h2 className="text-3xl md:text-5xl font-bold text-green-950 mb-4">
            Fresh Vegetables,<br />Fresh Life!
          </h2>

          <p className="text-gray-600 max-w-lg">
            Shop fresh vegetables at affordable prices.
            Choose your quantity and order with ease.
          </p>
        </div>
      </section>

      {/* Products */}
      <section className="max-w-7xl mx-auto px-5 pb-12">
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold">Our Vegetables</h2>
            <p className="text-gray-500 mt-1">
              Fresh vegetables at the best prices
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white border rounded-xl px-4 py-2">
            <Search size={20} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vegetables..."
              className="outline-none bg-transparent"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-500">
            Loading fresh vegetables...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-600">
            {error}
            <button
              onClick={loadVegetables}
              className="block mx-auto mt-4 rounded-lg bg-green-700 px-5 py-2 text-white"
            >
              Try Again
            </button>
          </div>
        ) : filteredVegetables.length === 0 ? (
          <div className="rounded-2xl bg-white border p-12 text-center">
            <Leaf size={40} className="mx-auto text-green-700 mb-4" />
            <h3 className="text-xl font-bold">
              {search ? "No vegetables found" : "No vegetables available today"}
            </h3>
            <p className="text-gray-500 mt-2">
              {search
                ? "Try searching with another name."
                : "Please check again later for fresh vegetables."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVegetables.map((vegetable) => {
              const weight = selectedWeights[vegetable.id] || 500;
              const price =
                Number(vegetable.price_per_kg) * weight / 1000;

              const imageUrl = getImageUrl(vegetable.image_path);

              return (
                <div
                  key={vegetable.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
                >
                 <div className="h-52 w-full bg-white rounded-xl overflow-hidden flex items-center justify-center border border-gray-100">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={vegetable.name}
                        loading="lazy"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <Leaf size={48} className="text-green-300" />
                    )}
                  </div>

                  <p className="text-xs text-green-700 mt-4">
                    Fresh Vegetables
                  </p>

                  <h3 className="text-xl font-bold mt-1">
                    {vegetable.name}
                  </h3>

                  {vegetable.description && (
                    <p className="text-sm text-gray-500 mt-1">
                      {vegetable.description}
                    </p>
                  )}

                  <p className="text-green-800 font-semibold mt-2">
                    ₹{Number(vegetable.price_per_kg).toFixed(2)} / kg
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    Available stock: {(vegetable.stock_grams / 1000).toFixed(2)} kg
                  </p>

                  <p className="text-sm font-medium mt-4 mb-2">
                    Select weight
                  </p>

                  <div className="grid grid-cols-4 gap-2">
                    {weights.map((option) => {
                      const disabled = option.value > vegetable.stock_grams;

                      return (
                        <button
                          key={option.value}
                          disabled={disabled}
                          onClick={() =>
                            setSelectedWeights((previous) => ({
                              ...previous,
                              [vegetable.id]: option.value,
                            }))
                          }
                          className={`rounded-lg border py-2 text-xs font-medium ${
                            disabled
                              ? "border-gray-100 bg-gray-100 text-gray-300 cursor-not-allowed"
                              : weight === option.value
                                ? "bg-green-700 text-white border-green-700"
                                : "border-gray-200 hover:border-green-600"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-between items-center mt-5">
                    <span className="text-lg font-bold">
                      ₹{price.toFixed(2)}
                    </span>

                    <button
                      onClick={() => addToCart(vegetable)}
                      disabled={vegetable.stock_grams < weight}
                      className="bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white rounded-xl px-4 py-2 flex items-center gap-2"
                    >
                      <Plus size={18} />
                      Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cart */}
      <section id="cart" className="max-w-7xl mx-auto px-5 pb-16">
        <div className="bg-white rounded-2xl border p-6">
          <h2 className="text-2xl font-bold flex gap-2 items-center">
            <ShoppingCart /> Your Shopping Cart
          </h2>

          {cart.length === 0 ? (
            <p className="text-gray-500 py-8">
              Your cart is empty. Start shopping!
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {cart.map((item) => (
                <div
                  key={`${item.id}-${item.weight}`}
                  className="flex flex-wrap justify-between items-center gap-4 border-b pb-4"
                >
                  <div>
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="text-sm text-gray-500">
                      {item.weight >= 1000
                        ? `${item.weight / 1000} kg`
                        : `${item.weight} g`}
                      {" "}× ₹
                      {(item.price * item.weight / 1000).toFixed(2)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() =>
                        updateQuantity(item.id, item.weight, -1)
                      }
                      className="border rounded-lg p-2"
                    >
                      <Minus size={16} />
                    </button>

                    <span className="font-bold">{item.quantity}</span>

                    <button
                      onClick={() =>
                        updateQuantity(item.id, item.weight, 1)
                      }
                      className="border rounded-lg p-2"
                    >
                      <Plus size={16} />
                    </button>

                    <button
                      onClick={() => removeItem(item.id, item.weight)}
                      className="text-red-500 p-2"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex justify-between text-xl font-bold pt-4">
                <span>Total Amount</span>
                <span className="text-green-700">
                  ₹{total.toFixed(2)}
                </span>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
  <p className="text-sm text-gray-500">
    Review your order before proceeding.
  </p>

  <button
    onClick={() => router.push("/checkout")}
    disabled={cart.length === 0}
    className="w-full sm:w-auto bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white font-semibold px-8 py-3 rounded-xl"
  >
    Proceed to Checkout →
  </button>
</div>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-green-900 text-white text-center p-6">
        <p className="font-semibold">Suresh Vegetable</p>
        <p className="text-sm text-green-200 mt-2">
          Freshness you can trust.
        </p>
      </footer>
    </main>
  );
}
