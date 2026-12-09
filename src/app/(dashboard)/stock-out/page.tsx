"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Trash2,
  X,
  ArrowUpFromLine,
  Calendar,
} from "lucide-react";

type StockOutReason = "RUSAK" | "HILANG" | "RETUR" | "LAINNYA";

interface ProductOption {
  id: string;
  kode: string;
  nama: string;
  satuan: string;
  stok: number;
}

interface StockOutRecord {
  id: string;
  kode: string;
  tanggal: string;
  jumlah: number;
  alasan: StockOutReason;
  catatan: string | null;
  product: {
    id: string;
    kode: string;
    nama: string;
    satuan: string;
  };
  user: {
    id: string;
    nama: string;
  };
}

const REASON_LABELS: Record<StockOutReason, { label: string; badge: string }> = {
  RUSAK: { label: "Barang Rusak", badge: "bg-red-100 text-red-800" },
  HILANG: { label: "Barang Hilang", badge: "bg-amber-100 text-amber-800" },
  RETUR: { label: "Retur ke Supplier", badge: "bg-purple-100 text-purple-800" },
  LAINNYA: { label: "Lainnya", badge: "bg-gray-100 text-gray-800" },
};

export default function StockOutPage() {
  const [records, setRecords] = useState<StockOutRecord[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [filterReason, setFilterReason] = useState("");
  const [showModal, setShowModal] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [formData, setFormData] = useState<{
    productId: string;
    jumlah: string;
    alasan: StockOutReason;
    tanggal: string;
    catatan: string;
  }>({
    productId: "",
    jumlah: "",
    alasan: "RUSAK",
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
      const [stockRes, prodRes] = await Promise.all([
        fetch("/api/stock-out"),
        fetch("/api/products"),
      ]);

      if (!stockRes.ok || !prodRes.ok) {
        throw new Error("Gagal mengambil data");
      }

      const [stockJson, prodJson] = await Promise.all([
        stockRes.json(),
        prodRes.json(),
      ]);

      setRecords(stockJson.data || []);
      setProducts(prodJson.data || []);
    } catch (err) {
      console.error("Failed to fetch stock-out data:", err);
      setErrorMsg("Gagal memuat data stok keluar dari server.");
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === formData.productId);
  const jumlahNum = Number.parseInt(formData.jumlah || "0", 10) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/stock-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        setShowModal(false);
        setFormData({
          productId: "",
          jumlah: "",
          alasan: "RUSAK",
          tanggal: todayStr,
          catatan: "",
        });
        fetchAllData();
      } else {
        alert(data.message || "Gagal mencatat stok keluar");
      }
    } catch (err) {
      console.error("Error submitting stock-out:", err);
      alert("Terjadi kesalahan saat menyimpan stok keluar");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (record: StockOutRecord) => {
    if (
      !confirm(
        `Batalkan stok keluar ${record.kode} (${record.product.nama} sebanyak ${record.jumlah} ${record.product.satuan})? Stok produk akan dikembalikan.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/stock-out/${record.id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (res.ok) {
        fetchAllData();
      } else {
        alert(data.message || "Gagal menghapus data stok keluar");
      }
    } catch (err) {
      console.error("Error deleting stock-out:", err);
      alert("Terjadi kesalahan saat menghapus data stok keluar");
    }
  };

  const filteredRecords = records.filter((rec) => {
    const q = search.toLowerCase();
    const matchSearch =
      rec.kode.toLowerCase().includes(q) ||
      rec.product.nama.toLowerCase().includes(q) ||
      rec.product.kode.toLowerCase().includes(q) ||
      (rec.catatan || "").toLowerCase().includes(q);
    const matchReason = filterReason ? rec.alasan === filterReason : true;
    return matchSearch && matchReason;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stok Keluar</h1>
          <p className="text-sm text-gray-500 mt-1">
            Catat pengurangan stok non-penjualan seperti barang rusak, hilang, atau retur ({records.length} riwayat)
          </p>
        </div>
        <button
          onClick={() => {
            setFormData({
              productId: "",
              jumlah: "",
              alasan: "RUSAK",
              tanggal: todayStr,
              catatan: "",
            });
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Catat Stok Keluar
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Cari kode, produk, atau catatan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={filterReason}
            onChange={(e) => setFilterReason(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Semua Alasan</option>
            <option value="RUSAK">Barang Rusak</option>
            <option value="HILANG">Barang Hilang</option>
            <option value="RETUR">Retur ke Supplier</option>
            <option value="LAINNYA">Lainnya</option>
          </select>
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
                <th className="px-4 py-3 text-center">Jumlah</th>
                <th className="px-4 py-3 text-center">Alasan</th>
                <th className="px-4 py-3 text-left">Catatan</th>
                <th className="px-4 py-3 text-left">Oleh</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                    Memuat riwayat stok keluar...
                  </td>
                </tr>
              ) : filteredRecords.length > 0 ? (
                filteredRecords.map((rec) => {
                  const reasonMeta = REASON_LABELS[rec.alasan] || REASON_LABELS.LAINNYA;
                  return (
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
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <ArrowUpFromLine className="w-3 h-3" />-{rec.jumlah}{" "}
                          {rec.product.satuan}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${reasonMeta.badge}`}
                        >
                          {reasonMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {rec.catatan || <span className="text-gray-400 italic">-</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{rec.user.nama}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleDelete(rec)}
                          title="Batalkan & kembalikan stok"
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                    Belum ada riwayat stok keluar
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
                Catat Stok Keluar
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
                  onChange={(e) =>
                    setFormData({ ...formData, productId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  disabled={submitting}
                >
                  <option value="">Pilih Produk</option>
                  {products.map((prod) => (
                    <option
                      key={prod.id}
                      value={prod.id}
                      disabled={prod.stok <= 0}
                    >
                      {prod.kode} - {prod.nama} (Tersedia: {prod.stok}{" "}
                      {prod.satuan})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jumlah Keluar *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedProduct ? selectedProduct.stok : undefined}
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
                    Alasan *
                  </label>
                  <select
                    value={formData.alasan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        alasan: e.target.value as StockOutReason,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={submitting}
                  >
                    <option value="RUSAK">Barang Rusak</option>
                    <option value="HILANG">Barang Hilang</option>
                    <option value="RETUR">Retur ke Supplier</option>
                    <option value="LAINNYA">Lainnya</option>
                  </select>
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
                <div
                  className={`rounded-lg p-3.5 text-sm border ${
                    jumlahNum > selectedProduct.stok
                      ? "bg-red-50 border-red-200 text-red-800"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  {jumlahNum > selectedProduct.stok ? (
                    <span>
                      Jumlah melebihi stok tersedia ({selectedProduct.stok}{" "}
                      {selectedProduct.satuan})!
                    </span>
                  ) : (
                    <span>
                      Sisa stok <span className="font-semibold">{selectedProduct.nama}</span>{" "}
                      setelah dikurangi: {selectedProduct.stok} &rarr;{" "}
                      <span className="font-bold">
                        {selectedProduct.stok - jumlahNum} {selectedProduct.satuan}
                      </span>
                    </span>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Catatan / Keterangan
                </label>
                <textarea
                  rows={2}
                  value={formData.catatan}
                  onChange={(e) =>
                    setFormData({ ...formData, catatan: e.target.value })
                  }
                  placeholder="Contoh: Kemasan bocor / kadaluarsa"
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
                  disabled={
                    submitting ||
                    (!!selectedProduct && jumlahNum > selectedProduct.stok)
                  }
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition"
                >
                  {submitting ? "Menyimpan..." : "Simpan Stok Keluar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
