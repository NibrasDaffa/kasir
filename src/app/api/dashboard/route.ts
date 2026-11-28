import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { success } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const [
      totalProducts,
      lowStockProducts,
      totalTransactions,
      todaySales,
      topProducts,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.findMany({
        where: { stok: { lte: prisma.product.fields.stokMinimum } },
        select: { id: true, nama: true, stok: true, stokMinimum: true, satuan: true },
        orderBy: { stok: "asc" },
        take: 5,
      }),
      prisma.transaction.count(),
      prisma.transaction.aggregate({
        where: {
          tanggal: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
        _sum: { total: true },
        _count: true,
      }),
      prisma.transactionItem.groupBy({
        by: ["productId"],
        _sum: { jumlah: true },
        orderBy: { _sum: { jumlah: "desc" } },
        take: 5,
      }),
    ]);

    const topProductDetails = await Promise.all(
      topProducts.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: { nama: true },
        });
        return { nama: product?.nama || "Unknown", terjual: item._sum.jumlah || 0 };
      })
    );

    return success({
      totalProducts,
      lowStockProducts,
      totalTransactions,
      todaySales: todaySales._sum.total || 0,
      todayTransactionCount: todaySales._count,
      topProducts: topProductDetails,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return error("Gagal memuat dashboard", 500);
  }
}