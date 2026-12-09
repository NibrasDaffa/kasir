"use client";

import { useState, useEffect } from "react";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Printer,
  X,
  CheckCircle2,
  History,
} from "lucide-react";

interface Product {
  id: string;
  kode: string;
  nama: string;
  satuan: string;
  hargaJual: number;
  stok: number;
  category: { id: string; nama: string };
}

interface Category {
  id: string;
  nama: string;
}

interface CartItem {
  product: Product;
  jumlah: number;
}

interface TransactionItemDetail {
  id: string;
  jumlah: number;
  hargaSatuan: number;
  subtotal: number;
  product: {
    id: string;
    kode: string;
    nama: string;
    satuan: string;
  };
}

interface TransactionRecord {
  id: string;
  kode: string;
  tanggal: string;
  total: number;
  bayar: number;
  kembalian: number;
  user: {
    id: string;
    nama: string;
  };
  items: TransactionItemDetail[];
}

export default function TransactionsPage() {
  const [activeTab, setActiveTab] = useState<"pos" | "history">("pos");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // POS filters & cart
  const [searchProduct, setSearchProduct] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bayarInput, setBayarInput] = useState("");

  // History search & receipt modal
  const [searchHistory, setSearchHistory] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<TransactionRecord | null>(
    null
  );

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [prodRes, catRes, trxRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
        fetch("/api/transactions"),
      ]);

      if (!prodRes.ok || !catRes.ok || !trxRes.ok) {
        throw new Error("Gagal mengambil data kasir");
      }

      const [prodJson, catJson, trxJson] = await Promise.all([
        prodRes.json(),
        catRes.json(),
        trxRes.json(),
      ]);

      setProducts(prodJson.data || []);
      setCategories(catJson.data || []);
      setTransactions(trxJson.data || []);
    } catch (err) {
      console.error("Failed to fetch POS data:", err);
      setErrorMsg("Gagal memuat data produk atau transaksi.");
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product: Product) => {
    if (product.stok <= 0) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        if (existing.jumlah >= product.stok) {
          alert(`Stok "${product.nama}" hanya tersedia ${product.stok} ${product.satuan}`);
          return prev;
        }
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, jumlah: c.jumlah + 1 } : c
        );
      }
      return [...prev, { product, jumlah: 1 }];
    });
  };

  const updateCartQty = (productId: string, newQty: number) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((c) => c.product.id !== productId));
      return;
    }

    setCart((prev) =>
      prev.map((c) => {
        if (c.product.id !== productId) return c;
        const clamped = Math.min(newQty, c.product.stok);
        return { ...c, jumlah: clamped };
      })
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  };

  const cartTotal = cart.reduce(
    (sum, item) => sum + Number(item.product.hargaJual) * item.jumlah,
    0
  );
  const bayarNum = Number(bayarInput || "0") || 0;
  const kembalian = bayarNum - cartTotal;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (bayarNum < cartTotal) {
      alert("Nominal pembayaran kurang dari total belanja");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.product.id,
            jumlah: c.jumlah,
          })),
          bayar: bayarNum,
        }),
      });

      const json = await res.json();

      if (res.ok) {
        setCart([]);
        setBayarInput("");
        setSelectedReceipt(json.data);
        fetchAllData();
      } else {
        alert(json.message || "Gagal memproses transaksi");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      alert("Terjadi kesalahan saat memproses pembayaran");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = searchProduct.toLowerCase();
    const matchSearch =
      p.nama.toLowerCase().includes(q) || p.kode.toLowerCase().includes(q);
    const matchCat = filterCategory ? p.category.id === filterCategory : true;
    return matchSearch && matchCat;
  });

  const filteredHistory = transactions.filter((trx) => {
    const q = searchHistory.toLowerCase();
    return (
      trx.kode.toLowerCase().includes(q) ||
      trx.user.nama.toLowerCase().includes(q) ||
      trx.items.some((item) => item.product.nama.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transaksi Kasir</h1>
          <p className="text-sm text-gray-500 mt-1">
            Point of Sale (POS) penjualan toko & riwayat nota transaksi
          </p>
        </div>

        <div className="inline-flex bg-white border border-gray-200 rounded-lg p-1 shadow-sm">
          <button
            onClick={() => setActiveTab("pos")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition ${
              activeTab === "pos"
                ? "bg-blue-600 text-white"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Kasir Baru
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition ${
              activeTab === "history"
                ? "bg-blue-600 text-white"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <History className="w-4 h-4" />
            Riwayat ({transactions.length})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {activeTab === "pos" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left: Product Catalog */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Cari produk atau scan kode..."
                    value={searchProduct}
                    onChange={(e) => setSearchProduct(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  />
                </div>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-500 text-sm">
                Memuat katalog produk...
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredProducts.map((product) => {
                  const inCart =
                    cart.find((c) => c.product.id === product.id)?.jumlah || 0;
                  const remaining = product.stok - inCart;
                  const outOfStock = product.stok <= 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={outOfStock || remaining <= 0}
                      onClick={() => addToCart(product)}
                      className={`text-left bg-white rounded-lg border p-4 transition shadow-sm flex flex-col justify-between ${
                        outOfStock || remaining <= 0
                          ? "border-gray-200 opacity-50 cursor-not-allowed"
                          : "border-gray-200 hover:border-blue-500 hover:shadow-md"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-xs text-gray-500">
                            {product.kode}
                          </span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              outOfStock
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            Stok: {product.stok} {product.satuan}
                          </span>
                        </div>
                        <h3 className="font-semibold text-gray-900 text-sm line-clamp-2">
                          {product.nama}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {product.category.nama}
                        </p>
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                        <span className="font-bold text-blue-600 text-sm">
                          Rp {Number(product.hargaJual).toLocaleString("id-ID")}
                        </span>
                        {inCart > 0 ? (
                          <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full font-medium">
                            {inCart} di keranjang
                          </span>
                        ) : (
                          <span className="text-xs text-blue-600 font-medium">
                            + Tambah
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-500 text-sm">
                Produk tidak ditemukan
              </div>
            )}
          </div>

          {/* Right: Cart & Payment */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden sticky top-6">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
                Keranjang Belanja
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-red-600 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
              {cart.length > 0 ? (
                cart.map((item) => (
                  <div key={item.product.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {item.product.nama}
                        </p>
                        <p className="text-xs text-gray-500">
                          Rp {Number(item.product.hargaJual).toLocaleString("id-ID")} /{" "}
                          {item.product.satuan}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="p-1 text-gray-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-gray-300 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.product.id, item.jumlah - 1)
                          }
                          className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-l-lg"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={item.product.stok}
                          value={item.jumlah}
                          onChange={(e) =>
                            updateCartQty(
                              item.product.id,
                              Number.parseInt(e.target.value || "1", 10) || 1
                            )
                          }
                          className="w-12 text-center text-sm font-medium focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={item.jumlah >= item.product.stok}
                          onClick={() =>
                            updateCartQty(item.product.id, item.jumlah + 1)
                          }
                          className="p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-40 rounded-r-lg"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-gray-900">
                        Rp{" "}
                        {(
                          Number(item.product.hargaJual) * item.jumlah
                        ).toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-400 text-sm">
                  Klik produk di sebelah kiri untuk menambahkan ke keranjang
                </div>
              )}
            </div>

            <form
              onSubmit={handleCheckout}
              className="p-4 bg-gray-50 border-t border-gray-200 space-y-4"
            >
              <div className="flex items-center justify-between text-base">
                <span className="font-medium text-gray-700">Total Tagihan</span>
                <span className="text-xl font-bold text-gray-900">
                  Rp {cartTotal.toLocaleString("id-ID")}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1.5">
                  Nominal Bayar (Rp) *
                </label>
                <input
                  type="number"
                  min={cartTotal}
                  value={bayarInput}
                  onChange={(e) => setBayarInput(e.target.value)}
                  placeholder="Masukkan uang pembayaran"
                  disabled={cart.length === 0 || submitting}
                  required
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-medium"
                />

                {cart.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={() => setBayarInput(String(cartTotal))}
                      className="text-xs px-2.5 py-1 bg-white border border-gray-300 rounded-md hover:bg-blue-50 hover:border-blue-300 text-gray-700"
                    >
                      Uang Pas
                    </button>
                    {[50000, 100000, 200000].map((nominal) => (
                      <button
                        key={nominal}
                        type="button"
                        onClick={() => setBayarInput(String(nominal))}
                        className="text-xs px-2.5 py-1 bg-white border border-gray-300 rounded-md hover:bg-blue-50 hover:border-blue-300 text-gray-700"
                      >
                        {nominal / 1000}rb
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {cart.length > 0 && bayarInput !== "" && (
                <div
                  className={`flex items-center justify-between p-3 rounded-lg text-sm font-medium ${
                    kembalian >= 0
                      ? "bg-green-50 text-green-800 border border-green-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}
                >
                  <span>{kembalian >= 0 ? "Kembalian" : "Kurang Bayar"}</span>
                  <span className="font-bold">
                    Rp {Math.abs(kembalian).toLocaleString("id-ID")}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  cart.length === 0 || bayarNum < cartTotal || submitting
                }
                className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition text-sm"
              >
                {submitting ? "Memproses..." : "Proses Pembayaran"}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* History Tab */
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Cari nomor nota, nama kasir, atau produk..."
                value={searchHistory}
                onChange={(e) => setSearchHistory(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Kode Nota</th>
                    <th className="px-4 py-3 text-left">Tanggal</th>
                    <th className="px-4 py-3 text-left">Kasir</th>
                    <th className="px-4 py-3 text-center">Item</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Bayar</th>
                    <th className="px-4 py-3 text-right">Kembalian</th>
                    <th className="px-4 py-3 text-center">Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                        Memuat riwayat transaksi...
                      </td>
                    </tr>
                  ) : filteredHistory.length > 0 ? (
                    filteredHistory.map((trx) => (
                      <tr key={trx.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-xs font-medium text-gray-900">
                          {trx.kode}
                        </td>
                        <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                          {new Date(trx.tanggal).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {trx.user.nama}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {trx.items.reduce((s, i) => s + i.jumlah, 0)} qty
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">
                          Rp {Number(trx.total).toLocaleString("id-ID")}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          Rp {Number(trx.bayar).toLocaleString("id-ID")}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-600">
                          Rp {Number(trx.kembalian).toLocaleString("id-ID")}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(trx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                        Belum ada riwayat transaksi
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nota / Struk */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-green-600 font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>Nota Transaksi</span>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="text-center border-b border-dashed border-gray-300 pb-4">
                <h3 className="text-lg font-bold text-gray-900">TOKO SEMBOX</h3>
                <p className="text-xs text-gray-500">
                  Bukti Pembayaran Penjualan
                </p>
              </div>

              <div className="space-y-1 text-xs text-gray-600 border-b border-dashed border-gray-300 pb-3">
                <div className="flex justify-between">
                  <span>No. Nota</span>
                  <span className="font-mono font-medium text-gray-900">
                    {selectedReceipt.kode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tanggal</span>
                  <span>
                    {new Date(selectedReceipt.tanggal).toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir</span>
                  <span>{selectedReceipt.user.nama}</span>
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-gray-300 pb-3">
                {selectedReceipt.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900">
                        {item.product.nama}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.jumlah} x Rp{" "}
                        {Number(item.hargaSatuan).toLocaleString("id-ID")}
                      </p>
                    </div>
                    <span className="font-medium text-gray-900">
                      Rp {Number(item.subtotal).toLocaleString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between font-bold text-base text-gray-900">
                  <span>Total</span>
                  <span>
                    Rp {Number(selectedReceipt.total).toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600 text-xs">
                  <span>Tunai / Bayar</span>
                  <span>
                    Rp {Number(selectedReceipt.bayar).toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex justify-between text-gray-900 font-semibold text-xs">
                  <span>Kembalian</span>
                  <span>
                    Rp{" "}
                    {Number(selectedReceipt.kembalian).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-100 transition text-sm font-medium"
              >
                <Printer className="w-4 h-4" />
                Cetak
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
