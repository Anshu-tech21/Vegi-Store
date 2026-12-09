
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Plus,
  Pencil,
  Trash2,
  LogOut,
  X,
  ImagePlus,
  Camera,
  Upload,
  Image as ImageIcon,
} from "lucide-react";

type Vegetable = {
  id: string;
  name: string;
  description: string | null;
  price_per_kg: number;
  stock_grams: number;
  image_path: string | null;
  is_available: boolean;
  created_at: string;
};

export default function AdminDashboard() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [products, setProducts] = useState<Vegetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [available, setAvailable] = useState(true);

  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  const loadProducts = useCallback(async () => {
    const { data, error } = await supabase
      .from("vegetables")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setProducts(data ?? []);
  }, [supabase]);

  useEffect(() => {
    async function initialize() {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/admin/login");
        return;
      }

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError || isAdmin !== true) {
        await supabase.auth.signOut();
        router.replace("/admin/login");
        return;
      }

      setAuthorized(true);
      await loadProducts();
      setLoading(false);
    }

    initialize();
  }, [supabase, router, loadProducts]);

  // Create a temporary preview URL for selected/captured images.
  useEffect(() => {
    if (!image) {
      setImagePreview(null);
      return;
    }

    const url = URL.createObjectURL(image);
    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [image]);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setMessage("");
    setImage(file);
    setRemoveExistingImage(false);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setPrice("");
    setStock("");
    setAvailable(true);
    setImage(null);
    setRemoveExistingImage(false);

    const cameraInput = document.getElementById(
      "product-camera"
    ) as HTMLInputElement | null;

    const uploadInput = document.getElementById(
      "product-image"
    ) as HTMLInputElement | null;

    if (cameraInput) cameraInput.value = "";
    if (uploadInput) uploadInput.value = "";
  }

  function startEditing(product: Vegetable) {
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description ?? "");
    setPrice(String(product.price_per_kg));
    setStock(String(product.stock_grams));
    setAvailable(product.is_available);
    setImage(null);
    setRemoveExistingImage(false);
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function removeImage() {
    setImage(null);
    setRemoveExistingImage(true);

    const cameraInput = document.getElementById(
      "product-camera"
    ) as HTMLInputElement | null;

    const uploadInput = document.getElementById(
      "product-image"
    ) as HTMLInputElement | null;

    if (cameraInput) cameraInput.value = "";
    if (uploadInput) uploadInput.value = "";
  }

  function getImageUrl(path: string | null) {
    if (!path) return null;

    return supabase.storage
      .from("vegetable-images")
      .getPublicUrl(path).data.publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (!name.trim() || !price || !stock) {
      setMessage("Please fill in all required fields.");
      return;
    }

    if (
      !Number.isFinite(Number(price)) ||
      !Number.isFinite(Number(stock)) ||
      Number(price) <= 0 ||
      Number(stock) < 0
    ) {
      setMessage("Enter a valid price and stock quantity.");
      return;
    }

    setSaving(true);

    const existingProduct = editingId
      ? products.find((p) => p.id === editingId)
      : null;

    const oldImagePath = existingProduct?.image_path ?? null;

    let imagePath: string | null = removeExistingImage
      ? null
      : oldImagePath;

    if (image) {
      const safeName = image.name.replace(/[^a-zA-Z0-9.-]/g, "-");
      const filePath = `${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("vegetable-images")
        .upload(filePath, image);

      if (uploadError) {
        setMessage(`Image upload failed: ${uploadError.message}`);
        setSaving(false);
        return;
      }

      imagePath = filePath;
    }

    const productData = {
      name: name.trim(),
      description: description.trim() || null,
      price_per_kg: Number(price),
      stock_grams: Number(stock),
      image_path: imagePath,
      is_available: available,
    };

    const result = editingId
      ? await supabase
          .from("vegetables")
          .update(productData)
          .eq("id", editingId)
      : await supabase.from("vegetables").insert(productData);

    if (result.error) {
      setMessage(result.error.message);
      setSaving(false);
      return;
    }

    // Remove the old storage image only after the database update succeeds.
    if (oldImagePath && oldImagePath !== imagePath) {
      await supabase.storage
        .from("vegetable-images")
        .remove([oldImagePath]);
    }

    setMessage(editingId ? "Product updated!" : "Product added!");

    resetForm();
    await loadProducts();
    setSaving(false);
  }

  async function toggleAvailability(product: Vegetable) {
    const { error } = await supabase
      .from("vegetables")
      .update({ is_available: !product.is_available })
      .eq("id", product.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    await loadProducts();
  }

  async function deleteProduct(product: Vegetable) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${product.name}?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("vegetables")
      .delete()
      .eq("id", product.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    if (product.image_path) {
      await supabase.storage
        .from("vegetable-images")
        .remove([product.image_path]);
    }

    setMessage("Product deleted.");
    await loadProducts();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
  }

  if (loading || !authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">Checking admin access...</p>
      </main>
    );
  }

  const existingImage = editingId
    ? getImageUrl(
        products.find((p) => p.id === editingId)?.image_path ?? null
      )
    : null;

  const displayedImage = imagePreview
    ? imagePreview
    : removeExistingImage
      ? null
      : existingImage;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 sm:px-8">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-green-800">
              Suresh Vegetable
            </h1>
            <p className="mt-1 text-gray-600">
              Admin Dashboard — Manage your daily products.
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 hover:bg-gray-100"
          >
            <LogOut size={18} />
            Logout
          </button>
        </header>

        {message && (
          <div className="mb-5 rounded-lg bg-green-50 p-3 text-green-800">
            {message}
          </div>
        )}

        <section className="mb-10 rounded-2xl border bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {editingId ? "Edit Vegetable" : "Add New Vegetable"}
            </h2>

            {editingId && (
              <button onClick={resetForm} className="text-gray-500">
                <X size={22} />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-1 block text-sm font-medium">
                Vegetable Name *
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Tomato"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Price per kg (₹) *
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                placeholder="e.g. 40"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Available Stock (grams) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
                placeholder="e.g. 5000"
                className="w-full rounded-lg border p-3"
              />
              <p className="mt-1 text-xs text-gray-500">
                Example: 5000 grams = 5 kg
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fresh local tomatoes"
                className="w-full rounded-lg border p-3"
              />
            </div>

            {/* Product Image Section */}
            <div className="sm:col-span-2">
              <label className="mb-3 block text-sm font-semibold">
                Product Image
              </label>

              <div className="grid gap-3 sm:grid-cols-2">

                {/* FIRST OPTION: TAKE PHOTO */}
                <label
                  htmlFor="product-camera"
                  className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-green-600 bg-green-50 p-5 font-semibold text-green-800 transition hover:bg-green-100"
                >
                  <Camera size={25} />
                  <span>Take Photo</span>
                </label>

                <input
                  id="product-camera"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleImageChange}
                />

                {/* SECOND OPTION: UPLOAD IMAGE */}
                <label
                  htmlFor="product-image"
                  className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 bg-white p-5 font-semibold text-gray-700 transition hover:border-green-600 hover:bg-green-50"
                >
                  <Upload size={25} />
                  <span>Upload Image</span>
                </label>

                <input
                  id="product-image"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Take a photo using your device camera or select an image
                from your gallery. Maximum size: 5 MB.
              </p>

              {/* IMAGE PREVIEW */}
              {displayedImage ? (
                <div className="mt-5 rounded-xl border bg-gray-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <ImageIcon size={18} className="text-green-700" />
                      Image Preview
                    </div>

                    <button
                      type="button"
                      onClick={removeImage}
                      className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={15} />
                      Remove
                    </button>
                  </div>

                  <img
                    src={displayedImage}
                    alt="Vegetable preview"
                    className="h-56 w-full rounded-lg object-contain bg-white"
                  />

                  {image && (
                    <p className="mt-2 truncate text-xs text-gray-500">
                      {image.name}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed bg-gray-50 p-8 text-gray-400">
                  <ImagePlus size={35} />
                  <p className="mt-2 text-sm">
                    No image selected
                  </p>
                </div>
              )}

              {editingId && !image && !removeExistingImage && existingImage && (
                <p className="mt-2 text-xs text-gray-500">
                  Your existing image will be kept unless you replace or remove it.
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 sm:col-span-2">
              <input
                id="available"
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="h-5 w-5 accent-green-700"
              />
              <label htmlFor="available" className="text-sm font-medium">
                Show this product to customers
              </label>
            </div>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                <Plus size={18} />
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Vegetable"
                    : "Add Vegetable"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* PRODUCT LIST */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold">Your Products</h2>
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-800">
              {products.length} products
            </span>
          </div>

          {products.length === 0 ? (
            <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
              No vegetables added yet. Add your first product above.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => {
                const imageUrl = getImageUrl(product.image_path);

                return (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-xl border bg-white shadow-sm"
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        className="h-44 w-full object-contain bg-white"
                      />
                    ) : (
                      <div className="flex h-44 items-center justify-center bg-green-50 text-green-700">
                        <ImagePlus size={40} />
                      </div>
                    )}

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold">
                          {product.name}
                        </h3>

                        <span
                          className={`rounded-full px-2 py-1 text-xs ${
                            product.is_available
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.is_available ? "Available" : "Hidden"}
                        </span>
                      </div>

                      <p className="mt-2 font-semibold text-green-800">
                        ₹{product.price_per_kg} / kg
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Stock: {(product.stock_grams / 1000).toFixed(2)} kg
                      </p>

                      {product.description && (
                        <p className="mt-2 text-sm text-gray-600">
                          {product.description}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                        <button
                          onClick={() => startEditing(product)}
                          className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          onClick={() => toggleAvailability(product)}
                          className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                        >
                          {product.is_available ? "Hide" : "Show"}
                        </button>

                        <button
                          onClick={() => deleteProduct(product)}
                          className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
