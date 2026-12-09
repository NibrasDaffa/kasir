"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Trash2,
  X,
  ArrowDownToLine,
  Calendar,
} from "lucide-react";

interface ProductOption {
  id: string;
  kode: string;
  nama: string;
  satuan: string;
  hargaBeli: number;
  stok: number;
}

interface SupplierOption {
  id: string;
  nama: string;
}

interface StockInRecord {
  id: string;
  kode: string;
  tanggal: string;
  jumlah: number;
  hargaBeli: number;
  totalHarga: number;
  catatan: string | null;
  product: {
    id: string;
    kode: string;
    nama: string;
    satuan: string;
  };
  supplier: {
    id: string;
    nama: string;
  };
  user: {
    id: string;
    nama: string;
  };
}

export default function StockInPage() {
  const [records, setRecords] = useState<StockInRecord[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [formData, setFormData] = useState({
    productId: "",
    supplierId: "",
    jumlah: "",
    hargaBeli: "",
    tanggal: todayStr,
    catatan: "",
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [stockRes, prodRes, supRes] = await Promise.all([
        fetch("/api/stock-in"),
        fetch("/api/products"),
        fetch("/api/suppliers"),
      ]);

      if (!stockRes.ok || !prodRes.ok || !supRes.ok) {
        throw new Error("Gagal mengambil data");
      }

      const [stockJson, prodJson, supJson] = await Promise.all([
        stockRes.json(),
        prodRes.json(),
        supRes.json(),
      ]);

      setRecords(stockJson.data || []);
      setProducts(prodJson.data || []);
      setSuppliers(supJson.data || []);
    } catch (err) {
      console.error("Failed to fetch stock-in data:", err);
      setErrorMsg("Gagal memuat data stok masuk dari server.");
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === formData.productId);
  const jumlahNum = Number.parseInt(formData.jumlah || "0", 10) || 0;
  const hargaBeliNum = Number(formData.hargaBeli || "0") || 0;
  const estimatedTotal = jumlahNum * hargaBeliNum;

  const handleProductChange = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    setFormData((prev) => ({
      ...prev,
      productId,
      hargaBeli: prod ? String(prod.hargaBeli) : prev.hargaBeli,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/stock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        setShowModal(false);
        setFormData({
          productId: "",
          supplierId: "",
          jumlah: "",
          hargaBeli: "",
          tanggal: todayStr,
          catatan: "",
        });
        fetchAllData();
      } else {
        alert(data.message || "Gagal mencatat stok masuk");
      }
    } catch (err) {
      console.error("Error submitting stock-in:", err);
      alert("Terjadi kesalahan saat menyimpan stok masuk");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (record: StockInRecord) => {
    if (
      !confirm(
        `Batalkan stok masuk ${record.kode} (${record.product.nama} sebanyak ${record.jumlah} ${record.product.satuan})? Stok produk akan dikurangi kembali.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/stock-in/${record.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (res.ok) {
        fetchAllData();
      } else {
        alert(data.message || "Gagal menghapus data stok masuk");
      }
    } catch (err) {
      console.error("Error deleting stock-in:", err);
      alert("Terjadi kesalahan saat menghapus data stok masuk");
    }
  };

  const filteredRecords = records.filter((rec) => {
    const q = search.toLowerCase();
    return (
      rec.kode.toLowerCase().includes(q) ||
      rec.product.nama.toLowerCase().includes(q) ||
      rec.product.kode.toLowerCase().includes(q) ||
      rec.supplier.nama.toLowerCase().includes(q) ||
      (rec.catatan || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stok Masuk</h1>
          <p className="text-sm text-gray-500 mt-1">
            Catat pembelian & penerimaan barang dari supplier ({records.length} riwayat)
          </p>
        </div>
        <button
          onClick={() => {
            setFormData({
              productId: "",
              supplierId: "",
              jumlah: "",
              hargaBeli: "",
              tanggal: todayStr,
              catatan: "",
            });
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Catat Stok Masuk
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari kode transaksi, produk, supplier, atau catatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Kode</th>
                <th className="px-4 py-3 text-left">Tanggal</th>
                <th className="px-4 py-3 text-left">Produk</th>
                <th className="px-4 py-3 text-left">Supplier</th>
                <th className="px-4 py-3 text-center">Jumlah</th>
                <th className="px-4 py-3 text-right">Harga Beli</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3 text-left">Oleh</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                    Memuat riwayat stok masuk...
                  </td>
                </tr>
              ) : filteredRecords.length > 0 ? (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-900">
                      {rec.kode}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {new Date(rec.tanggal).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">
                        {rec.product.nama}
                      </div>
                      <div className="text-xs text-gray-500">
                        {rec.product.kode}
                        {rec.catatan ? ` • ${rec.catatan}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {rec.supplier.nama}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <ArrowDownToLine className="w-3 h-3" />+{rec.jumlah}{" "}
                        {rec.product.satuan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">
                      Rp {Number(rec.hargaBeli).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      Rp {Number(rec.totalHarga).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{rec.user.nama}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDelete(rec)}
                        title="Batalkan & kurangi stok"
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                    Belum ada riwayat stok masuk
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                Catat Stok Masuk Baru
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Produk *
                </label>
                <select
                  value={formData.productId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  disabled={submitting}
                >
                  <option value="">Pilih Produk</option>
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.kode} - {prod.nama} (Stok saat ini: {prod.stok}{" "}
                      {prod.satuan})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Supplier *
                </label>
                <select
                  value={formData.supplierId}
                  onChange={(e) =>
                    setFormData({ ...formData, supplierId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  disabled={submitting}
                >
                  <option value="">Pilih Supplier</option>
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jumlah Masuk *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formData.jumlah}
                    onChange={(e) =>
                      setFormData({ ...formData, jumlah: e.target.value })
                    }
                    placeholder="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Harga Beli / Satuan *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.hargaBeli}
                    onChange={(e) =>
                      setFormData({ ...formData, hargaBeli: e.target.value })
                    }
                    placeholder="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tanggal *
                  </label>
                  <input
                    type="date"
                    value={formData.tanggal}
                    onChange={(e) =>
                      setFormData({ ...formData, tanggal: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={submitting}
                  />
                </div>
              </div>

              {selectedProduct && jumlahNum > 0 && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3.5 text-sm flex items-center justify-between">
                  <div className="text-blue-800">
                    Stok <span className="font-semibold">{selectedProduct.nama}</span>:{" "}
                    {selectedProduct.stok} &rarr;{" "}
                    <span className="font-bold">
                      {selectedProduct.stok + jumlahNum} {selectedProduct.satuan}
                    </span>
                  </div>
                  <div className="font-semibold text-blue-900">
                    Total: Rp {estimatedTotal.toLocaleString("id-ID")}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Catatan
                </label>
                <textarea
                  rows={2}
                  value={formData.catatan}
                  onChange={(e) =>
                    setFormData({ ...formData, catatan: e.target.value })
                  }
                  placeholder="Contoh: Pembelian rutin mingguan / No. Faktur"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  disabled={submitting}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition"
                >
                  {submitting ? "Menyimpan..." : "Simpan Stok Masuk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
