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
    const transactions = await prisma.transaction.findMany({
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
      include: {
        user: {
          select: {
            id: true,
            nama: true,
            username: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                kode: true,
                nama: true,
                satuan: true,
              },
            },
          },
        },
      },
    });

    const formatted = transactions.map((trx) => ({
      ...trx,
      total: Number(trx.total),
      bayar: Number(trx.bayar),
      kembalian: Number(trx.kembalian),
      items: trx.items.map((item) => ({
        ...item,
        hargaSatuan: Number(item.hargaSatuan),
        subtotal: Number(item.subtotal),
      })),
    }));

    return success(formatted);
  } catch (err) {
    console.error("GET /api/transactions error:", err);
    return error("Gagal memuat riwayat transaksi", 500);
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
    const rawItems: Array<{ productId?: string; jumlah?: number }> = Array.isArray(
      body.items
    )
      ? body.items
      : [];
    const bayar = Number(body.bayar);

    if (rawItems.length === 0) {
      return error("Keranjang belanja masih kosong", 400);
    }

    if (Number.isNaN(bayar) || bayar < 0) {
      return error("Nominal pembayaran tidak valid", 400);
    }

    // Gabungkan item dengan productId yang sama
    const mergedMap = new Map<string, number>();
    for (const item of rawItems) {
      const pid = item.productId?.trim();
      const qty = Number.parseInt(String(item.jumlah ?? "0"), 10);
      if (!pid || Number.isNaN(qty) || qty <= 0) {
        return error("Data item keranjang tidak valid", 400);
      }
      mergedMap.set(pid, (mergedMap.get(pid) || 0) + qty);
    }

    const now = new Date();
    const prefix = formatDatePrefix(now, "TRX");

    const created = await prisma.$transaction(async (tx) => {
      const productIds = Array.from(mergedMap.keys());
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));

      let total = 0;
      const itemsToCreate: Array<{
        productId: string;
        jumlah: number;
        hargaSatuan: number;
        subtotal: number;
      }> = [];

      for (const [productId, jumlah] of mergedMap.entries()) {
        const prod = productMap.get(productId);
        if (!prod) {
          throw new Error("VALIDATION:Salah satu produk tidak ditemukan");
        }
        if (prod.stok < jumlah) {
          throw new Error(
            `VALIDATION:Stok "${prod.nama}" tidak mencukupi (tersisa ${prod.stok} ${prod.satuan})`
          );
        }

        const hargaSatuan = Number(prod.hargaJual);
        const subtotal = hargaSatuan * jumlah;
        total += subtotal;

        itemsToCreate.push({
          productId,
          jumlah,
          hargaSatuan,
          subtotal,
        });
      }

      if (bayar < total) {
        throw new Error(
          `VALIDATION:Nominal bayar (Rp ${bayar.toLocaleString(
            "id-ID"
          )}) kurang dari total belanja (Rp ${total.toLocaleString("id-ID")})`
        );
      }

      const kembalian = bayar - total;

      const latestToday = await tx.transaction.findFirst({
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

      const trx = await tx.transaction.create({
        data: {
          kode,
          tanggal: now,
          total,
          bayar,
          kembalian,
          userId,
          items: {
            create: itemsToCreate,
          },
        },
        include: {
          user: {
            select: { id: true, nama: true, username: true },
          },
          items: {
            include: {
              product: {
                select: { id: true, kode: true, nama: true, satuan: true },
              },
            },
          },
        },
      });

      for (const item of itemsToCreate) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stok: { decrement: item.jumlah },
          },
        });
      }

      return trx;
    });

    return success(
      {
        ...created,
        total: Number(created.total),
        bayar: Number(created.bayar),
        kembalian: Number(created.kembalian),
        items: created.items.map((item) => ({
          ...item,
          hargaSatuan: Number(item.hargaSatuan),
          subtotal: Number(item.subtotal),
        })),
      },
      "Transaksi berhasil disimpan",
      201
    );
  } catch (err: unknown) {
    if (err instanceof Error && err.message.startsWith("VALIDATION:")) {
      return error(err.message.replace("VALIDATION:", ""), 400);
    }
    console.error("POST /api/transactions error:", err);
    return error("Gagal memproses transaksi", 500);
  }
}
