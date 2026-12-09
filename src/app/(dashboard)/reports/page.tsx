"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Printer,
  TrendingUp,
  Wallet,
  ArrowDownToLine,
  Package,
  Calendar,
} from "lucide-react";

interface ReportData {
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    estimatedProfit: number;
    totalPurchaseCost: number;
    totalStockInQty: number;
    totalStockOutQty: number;
    totalInventoryValue: number;
    lowStockCount: number;
  };
  transactions: Array<{
    id: string;
    kode: string;
    tanggal: string;
    kasir: string;
    totalItem: number;
    total: number;
    profit: number;
  }>;
  stockIns: Array<{
    id: string;
    kode: string;
    tanggal: string;
    produk: string;
    kodeProduk: string;
    satuan: string;
    supplier: string;
    jumlah: number;
    hargaBeli: number;
    subtotal: number;
    oleh: string;
  }>;
  stockOuts: Array<{
    id: string;
    kode: string;
    tanggal: string;
    produk: string;
    kodeProduk: string;
    satuan: string;
    jumlah: number;
    alasan: string;
    oleh: string;
    catatan: string | null;
  }>;
  inventory: Array<{
    id: string;
    kode: string;
    nama: string;
    kategori: string;
    satuan: string;
    stok: number;
    stokMinimum: number;
    hargaBeli: number;
    hargaJual: number;
    nilaiAset: number;
  }>;
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<
    "sales" | "stockIn" | "stockOut" | "inventory"
  >("sales");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchReport = useCallback(async (start: string, end: string) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      if (start) params.set("startDate", start);
      if (end) params.set("endDate", end);

      const query = params.toString();
      const res = await fetch(`/api/reports${query ? `?${query}` : ""}`);
      if (!res.ok) throw new Error("Gagal mengambil laporan");
      const json = await res.json();
      setData(json.data);
    } catch (err) {
      console.error("Report fetch error:", err);
      setErrorMsg("Gagal memuat data laporan dari server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport(startDate, endDate);
  }, [fetchReport, startDate, endDate]);

  const setPresetToday = () => {
    const today = new Date().toISOString().slice(0, 10);
    setStartDate(today);
    setEndDate(today);
  };

  const setPresetThisMonth = () => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .slice(0, 10);
    setStartDate(first);
    setEndDate(last);
  };

  const setPresetAll = () => {
    setStartDate("");
    setEndDate("");
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Laporan Toko</h1>
          <p className="text-sm text-gray-500 mt-1">
            Rekapitulasi penjualan, pergerakan stok masuk/keluar, dan nilai inventori
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition text-sm font-medium self-start sm:self-auto"
        >
          <Printer className="w-4 h-4" />
          Cetak Laporan
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Filter Tanggal */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Dari Tanggal
            </label>
            <div className="relative">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Sampai Tanggal
            </label>
            <div className="relative">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-500 inline-flex items-center gap-1 mr-1">
            <Calendar className="w-3.5 h-3.5" /> Periode Cepat:
          </span>
          <button
            type="button"
            onClick={setPresetToday}
            className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={setPresetThisMonth}
            className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700"
          >
            Bulan Ini
          </button>
          <button
            type="button"
            onClick={setPresetAll}
            className={`px-3 py-1.5 text-xs font-medium border rounded-lg ${
              !startDate && !endDate
                ? "bg-blue-50 border-blue-200 text-blue-700"
                : "border-gray-300 hover:bg-gray-50 text-gray-700"
            }`}
          >
            Semua Waktu
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Omzet Penjualan</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                Rp {(summary?.totalRevenue ?? 0).toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {summary?.totalTransactions ?? 0} transaksi
              </p>
            </div>
            <div className="bg-green-500 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Estimasi Laba Kotor</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                Rp {(summary?.estimatedProfit ?? 0).toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Selisih harga jual & modal
              </p>
            </div>
            <div className="bg-blue-500 p-3 rounded-lg">
              <Wallet className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pembelian Stok Masuk</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                Rp {(summary?.totalPurchaseCost ?? 0).toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                +{summary?.totalStockInQty ?? 0} masuk • -
                {summary?.totalStockOutQty ?? 0} keluar
              </p>
            </div>
            <div className="bg-amber-500 p-3 rounded-lg">
              <ArrowDownToLine className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Nilai Aset Inventori</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                Rp {(summary?.totalInventoryValue ?? 0).toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {summary?.lowStockCount ?? 0} produk stok menipis
              </p>
            </div>
            <div className="bg-purple-500 p-3 rounded-lg">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Report Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200 px-4 pt-3 flex flex-wrap gap-2">
          {[
            { id: "sales", label: `Penjualan (${data?.transactions.length ?? 0})` },
            { id: "stockIn", label: `Stok Masuk (${data?.stockIns.length ?? 0})` },
            { id: "stockOut", label: `Stok Keluar (${data?.stockOuts.length ?? 0})` },
            { id: "inventory", label: `Stok Inventori (${data?.inventory.length ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(
                  tab.id as "sales" | "stockIn" | "stockOut" | "inventory"
                )
              }
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              Memuat laporan...
            </div>
          ) : activeTab === "sales" ? (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Kode Nota</th>
                  <th className="px-4 py-3 text-left">Tanggal</th>
                  <th className="px-4 py-3 text-left">Kasir</th>
                  <th className="px-4 py-3 text-center">Jumlah Item</th>
                  <th className="px-4 py-3 text-right">Total Penjualan</th>
                  <th className="px-4 py-3 text-right">Estimasi Laba</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data && data.transactions.length > 0 ? (
                  data.transactions.map((trx) => (
                    <tr key={trx.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-900">
                        {trx.kode}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {new Date(trx.tanggal).toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{trx.kasir}</td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {trx.totalItem}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">
                        Rp {trx.total.toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-green-700">
                        Rp {trx.profit.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      Tidak ada data penjualan pada periode ini
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : activeTab === "stockIn" ? (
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
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data && data.stockIns.length > 0 ? (
                  data.stockIns.map((si) => (
                    <tr key={si.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-900">
                        {si.kode}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {new Date(si.tanggal).toLocaleDateString("id-ID")}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {si.produk}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{si.supplier}</td>
                      <td className="px-4 py-3 text-center text-green-700 font-medium">
                        +{si.jumlah} {si.satuan}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        Rp {si.hargaBeli.toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">
                        Rp {si.subtotal.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Tidak ada data stok masuk pada periode ini
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : activeTab === "stockOut" ? (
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
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data && data.stockOuts.length > 0 ? (
                  data.stockOuts.map((so) => (
                    <tr key={so.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-900">
                        {so.kode}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {new Date(so.tanggal).toLocaleDateString("id-ID")}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {so.produk}
                      </td>
                      <td className="px-4 py-3 text-center text-red-700 font-medium">
                        -{so.jumlah} {so.satuan}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {so.alasan}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {so.catatan || "-"}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{so.oleh}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Tidak ada data stok keluar pada periode ini
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Kode</th>
                  <th className="px-4 py-3 text-left">Nama Produk</th>
                  <th className="px-4 py-3 text-left">Kategori</th>
                  <th className="px-4 py-3 text-center">Stok</th>
                  <th className="px-4 py-3 text-right">Harga Beli</th>
                  <th className="px-4 py-3 text-right">Harga Jual</th>
                  <th className="px-4 py-3 text-right">Nilai Aset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data && data.inventory.length > 0 ? (
                  data.inventory.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-900">
                        {item.kode}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {item.nama}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {item.kategori}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.stok <= item.stokMinimum
                              ? "bg-red-100 text-red-800"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {item.stok} {item.satuan}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        Rp {item.hargaBeli.toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        Rp {item.hargaJual.toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">
                        Rp {item.nilaiAset.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Tidak ada data inventori
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
