import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StockOutReason } from "@prisma/client";
import { success, error, unauthorized } from "@/lib/api-response";

const VALID_REASONS: StockOutReason[] = ["RUSAK", "HILANG", "RETUR", "LAINNYA"];

function formatDatePrefix(date: Date, prefix: string) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${prefix}-${y}${m}${d}-`;
}

export async function GET() {
  try {
    const stockOuts = await prisma.stockOut.findMany({
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
      include: {
        product: {
          select: {
            id: true,
            kode: true,
            nama: true,
            satuan: true,
            stok: true,
          },
        },
        user: {
          select: {
            id: true,
            nama: true,
            username: true,
          },
        },
      },
    });

    return success(stockOuts);
  } catch (err) {
    console.error("GET /api/stock-out error:", err);
    return error("Gagal memuat riwayat stok keluar", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    let userId = session.user.id;
    if (!userId && session.user.username) {
      const user = await prisma.user.findUnique({
        where: { username: session.user.username },
      });
      if (user) userId = user.id;
    }

    if (!userId) {
      return unauthorized("Sesi pengguna tidak valid, silakan login ulang");
    }

    const body = await req.json();
    const productId = body.productId?.trim();
    const jumlah = Number.parseInt(String(body.jumlah ?? "0"), 10);
    const alasan = body.alasan as StockOutReason;
    const catatan = body.catatan?.trim() || null;
    const tanggal = body.tanggal ? new Date(body.tanggal) : new Date();

    if (!productId) {
      return error("Produk wajib dipilih", 400);
    }

    if (Number.isNaN(jumlah) || jumlah <= 0) {
      return error("Jumlah stok keluar harus lebih dari 0", 400);
    }

    if (!VALID_REASONS.includes(alasan)) {
      return error("Alasan stok keluar tidak valid", 400);
    }

    if (Number.isNaN(tanggal.getTime())) {
      return error("Format tanggal tidak valid", 400);
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return error("Produk tidak ditemukan", 404);
    }

    if (product.stok < jumlah) {
      return error(
        `Stok "${product.nama}" tidak mencukupi (tersedia: ${product.stok} ${product.satuan})`,
        400
      );
    }

    const prefix = formatDatePrefix(tanggal, "SO");
    const latestToday = await prisma.stockOut.findFirst({
      where: { kode: { startsWith: prefix } },
      orderBy: { kode: "desc" },
      select: { kode: true },
    });

    let nextNumber = 1;
    if (latestToday?.kode) {
      const lastSeq = Number.parseInt(latestToday.kode.slice(prefix.length), 10);
      if (!Number.isNaN(lastSeq)) nextNumber = lastSeq + 1;
    }
    const kode = `${prefix}${String(nextNumber).padStart(3, "0")}`;

    const created = await prisma.$transaction(async (tx) => {
      const freshProduct = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!freshProduct || freshProduct.stok < jumlah) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      const stockOut = await tx.stockOut.create({
        data: {
          kode,
          tanggal,
          jumlah,
          alasan,
          catatan,
          productId,
          userId,
        },
        include: {
          product: {
            select: { id: true, kode: true, nama: true, satuan: true, stok: true },
          },
          user: {
            select: { id: true, nama: true, username: true },
          },
        },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          stok: { decrement: jumlah },
        },
      });

      return stockOut;
    });

    return success(
      created,
      "Stok keluar berhasil dicatat dan stok produk dikurangi",
      201
    );
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "INSUFFICIENT_STOCK") {
      return error("Stok produk tidak mencukupi", 400);
    }
    console.error("POST /api/stock-out error:", err);
    return error("Gagal menyimpan data stok keluar", 500);
  }
}
