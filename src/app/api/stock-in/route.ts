import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error, unauthorized } from "@/lib/api-response";

function formatDatePrefix(date: Date, prefix: string) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${prefix}-${y}${m}${d}-`;
}

export async function GET() {
  try {
    const stockIns = await prisma.stockIn.findMany({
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
        supplier: {
          select: {
            id: true,
            nama: true,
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

    const formatted = stockIns.map((item) => ({
      ...item,
      hargaBeli: Number(item.hargaBeli),
      totalHarga: Number(item.hargaBeli) * item.jumlah,
    }));

    return success(formatted);
  } catch (err) {
    console.error("GET /api/stock-in error:", err);
    return error("Gagal memuat riwayat stok masuk", 500);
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
    const supplierId = body.supplierId?.trim();
    const jumlah = Number.parseInt(String(body.jumlah ?? "0"), 10);
    const hargaBeli = Number(body.hargaBeli);
    const catatan = body.catatan?.trim() || null;
    const tanggal = body.tanggal ? new Date(body.tanggal) : new Date();

    if (!productId || !supplierId) {
      return error("Produk dan supplier wajib dipilih", 400);
    }

    if (Number.isNaN(jumlah) || jumlah <= 0) {
      return error("Jumlah stok masuk harus lebih dari 0", 400);
    }

    if (Number.isNaN(hargaBeli) || hargaBeli < 0) {
      return error("Harga beli satuan harus berupa angka yang valid", 400);
    }

    if (Number.isNaN(tanggal.getTime())) {
      return error("Format tanggal tidak valid", 400);
    }

    const [product, supplier] = await Promise.all([
      prisma.product.findUnique({ where: { id: productId } }),
      prisma.supplier.findUnique({ where: { id: supplierId } }),
    ]);

    if (!product) return error("Produk tidak ditemukan", 404);
    if (!supplier) return error("Supplier tidak ditemukan", 404);

    const prefix = formatDatePrefix(tanggal, "SI");
    const latestToday = await prisma.stockIn.findFirst({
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
      const stockIn = await tx.stockIn.create({
        data: {
          kode,
          tanggal,
          jumlah,
          hargaBeli,
          productId,
          supplierId,
          userId,
          catatan,
        },
        include: {
          product: {
            select: { id: true, kode: true, nama: true, satuan: true, stok: true },
          },
          supplier: {
            select: { id: true, nama: true },
          },
          user: {
            select: { id: true, nama: true, username: true },
          },
        },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          stok: { increment: jumlah },
          hargaBeli,
        },
      });

      return stockIn;
    });

    return success(
      {
        ...created,
        hargaBeli: Number(created.hargaBeli),
        totalHarga: Number(created.hargaBeli) * created.jumlah,
      },
      "Stok masuk berhasil dicatat dan stok produk diperbarui",
      201
    );
  } catch (err) {
    console.error("POST /api/stock-in error:", err);
    return error("Gagal menyimpan data stok masuk", 500);
  }
}
