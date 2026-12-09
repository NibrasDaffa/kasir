import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (startDateParam) {
      const start = new Date(`${startDateParam}T00:00:00`);
      if (!Number.isNaN(start.getTime())) {
        dateFilter.gte = start;
      }
    }
    if (endDateParam) {
      const end = new Date(`${endDateParam}T23:59:59.999`);
      if (!Number.isNaN(end.getTime())) {
        dateFilter.lte = end;
      }
    }

    const tanggalWhere =
      dateFilter.gte || dateFilter.lte ? { tanggal: dateFilter } : {};

    const transactions = await prisma.transaction.findMany({
      where: tanggalWhere,
      orderBy: { tanggal: "desc" },
      include: {
        user: { select: { nama: true } },
        items: {
          include: {
            product: {
              select: {
                kode: true,
                nama: true,
                satuan: true,
                hargaBeli: true,
              },
            },
          },
        },
      },
    });

    const stockIns = await prisma.stockIn.findMany({
      where: tanggalWhere,
      orderBy: { tanggal: "desc" },
      include: {
        product: { select: { kode: true, nama: true, satuan: true } },
        supplier: { select: { nama: true } },
        user: { select: { nama: true } },
      },
    });

    const stockOuts = await prisma.stockOut.findMany({
      where: tanggalWhere,
      orderBy: { tanggal: "desc" },
      include: {
        product: { select: { kode: true, nama: true, satuan: true } },
        user: { select: { nama: true } },
      },
    });

    const products = await prisma.product.findMany({
      orderBy: { kode: "asc" },
      include: {
        category: { select: { nama: true } },
      },
    });

    let totalRevenue = 0;
    let estimatedProfit = 0;

    const formattedTransactions = transactions.map((trx) => {
      const total = Number(trx.total);
      totalRevenue += total;

      let trxProfit = 0;
      const items = trx.items.map((item) => {
        const hargaSatuan = Number(item.hargaSatuan);
        const hargaModal = Number(item.product.hargaBeli);
        const subtotal = Number(item.subtotal);
        trxProfit += (hargaSatuan - hargaModal) * item.jumlah;
        return {
          id: item.id,
          jumlah: item.jumlah,
          hargaSatuan,
          subtotal,
          product: {
            kode: item.product.kode,
            nama: item.product.nama,
            satuan: item.product.satuan,
          },
        };
      });

      estimatedProfit += trxProfit;

      return {
        id: trx.id,
        kode: trx.kode,
        tanggal: trx.tanggal,
        kasir: trx.user.nama,
        totalItem: trx.items.reduce((s, i) => s + i.jumlah, 0),
        total,
        bayar: Number(trx.bayar),
        kembalian: Number(trx.kembalian),
        profit: trxProfit,
        items,
      };
    });

    let totalPurchaseCost = 0;
    let totalStockInQty = 0;
    const formattedStockIns = stockIns.map((si) => {
      const hargaBeli = Number(si.hargaBeli);
      const subtotal = hargaBeli * si.jumlah;
      totalPurchaseCost += subtotal;
      totalStockInQty += si.jumlah;
      return {
        id: si.id,
        kode: si.kode,
        tanggal: si.tanggal,
        produk: si.product.nama,
        kodeProduk: si.product.kode,
        satuan: si.product.satuan,
        supplier: si.supplier.nama,
        jumlah: si.jumlah,
        hargaBeli,
        subtotal,
        oleh: si.user.nama,
        catatan: si.catatan,
      };
    });

    let totalStockOutQty = 0;
    const formattedStockOuts = stockOuts.map((so) => {
      totalStockOutQty += so.jumlah;
      return {
        id: so.id,
        kode: so.kode,
        tanggal: so.tanggal,
        produk: so.product.nama,
        kodeProduk: so.product.kode,
        satuan: so.product.satuan,
        jumlah: so.jumlah,
        alasan: so.alasan,
        oleh: so.user.nama,
        catatan: so.catatan,
      };
    });

    let totalInventoryValue = 0;
    let lowStockCount = 0;
    const inventory = products.map((p) => {
      const hargaBeli = Number(p.hargaBeli);
      const hargaJual = Number(p.hargaJual);
      const nilaiAset = hargaBeli * p.stok;
      totalInventoryValue += nilaiAset;
      if (p.stok <= p.stokMinimum) lowStockCount += 1;
      return {
        id: p.id,
        kode: p.kode,
        nama: p.nama,
        kategori: p.category.nama,
        satuan: p.satuan,
        stok: p.stok,
        stokMinimum: p.stokMinimum,
        hargaBeli,
        hargaJual,
        nilaiAset,
      };
    });

    return success({
      summary: {
        totalRevenue,
        totalTransactions: formattedTransactions.length,
        estimatedProfit,
        totalPurchaseCost,
        totalStockInQty,
        totalStockOutQty,
        totalInventoryValue,
        lowStockCount,
      },
      transactions: formattedTransactions,
      stockIns: formattedStockIns,
      stockOuts: formattedStockOuts,
      inventory,
    });
  } catch (err) {
    console.error("GET /api/reports error:", err);
    return error("Gagal memuat data laporan", 500);
  }
}
