import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  Package,
  AlertTriangle,
  TrendingUp,
  ShoppingCart,
} from "lucide-react";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalProducts,
    lowStockCount,
    lowStockProductsData,
    totalTransactions,
    todaySalesAgg,
    topProductsGroup,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({
      where: { stok: { lte: prisma.product.fields.stokMinimum } },
    }),
    prisma.product.findMany({
      where: { stok: { lte: prisma.product.fields.stokMinimum } },
      select: { id: true, nama: true, stok: true, stokMinimum: true, satuan: true },
      orderBy: { stok: "asc" },
      take: 10,
    }),
    prisma.transaction.count(),
    prisma.transaction.aggregate({
      where: {
        tanggal: {
          gte: startOfToday,
        },
      },
      _sum: { total: true },
    }),
    prisma.transactionItem.groupBy({
      by: ["productId"],
      _sum: { jumlah: true },
      orderBy: { _sum: { jumlah: "desc" } },
      take: 5,
    }),
  ]);

  const topProductIds = topProductsGroup.map((item) => item.productId);
  const topProductRecords = topProductIds.length
    ? await prisma.product.findMany({
        where: { id: { in: topProductIds } },
        select: { id: true, nama: true },
      })
    : [];
  const productNameMap = new Map(topProductRecords.map((p) => [p.id, p.nama]));

  const topProducts = topProductsGroup.map((item) => ({
    name: productNameMap.get(item.productId) || "Unknown",
    sold: item._sum.jumlah || 0,
  }));

  const todaySalesTotal = Number(todaySalesAgg._sum.total || 0);

  const stats = [
    {
      title: "Total Produk",
      value: totalProducts.toLocaleString("id-ID"),
      icon: Package,
      color: "bg-blue-500",
    },
    {
      title: "Stok Menipis",
      value: lowStockCount.toLocaleString("id-ID"),
      icon: AlertTriangle,
      color: "bg-red-500",
    },
    {
      title: "Penjualan Hari Ini",
      value: `Rp ${todaySalesTotal.toLocaleString("id-ID")}`,
      icon: TrendingUp,
      color: "bg-green-500",
    },
    {
      title: "Total Transaksi",
      value: totalTransactions.toLocaleString("id-ID"),
      icon: ShoppingCart,
      color: "bg-purple-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Selamat datang kembali, {session.user.name}! Berikut ringkasan toko hari ini.
        </p>
      </div>

      {/* 4 Kartu Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {stat.value}
                  </p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2 Tabel: Stok Menipis & Produk Terlaris */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tabel Stok Menipis */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Stok Menipis
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Produk</th>
                  <th className="px-4 py-3 text-center">Stok</th>
                  <th className="px-4 py-3 text-center">Minimum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lowStockProductsData.length > 0 ? (
                  lowStockProductsData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {item.nama}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          {item.stok} {item.satuan}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-500">
                        {item.stokMinimum} {item.satuan}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-gray-500"
                    >
                      Tidak ada produk dengan stok menipis
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tabel Produk Terlaris */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-500" />
              Produk Terlaris
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Produk</th>
                  <th className="px-4 py-3 text-center">Terjual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topProducts.length > 0 ? (
                  topProducts.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {item.name}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {item.sold}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={2}
                      className="px-4 py-8 text-center text-gray-500"
                    >
                      Belum ada data penjualan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
