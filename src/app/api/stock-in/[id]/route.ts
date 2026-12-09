import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error, notFound, unauthorized } from "@/lib/api-response";

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await ctx.params;
    const existing = await prisma.stockIn.findUnique({
      where: { id },
      include: {
        product: {
          select: { id: true, nama: true, stok: true },
        },
      },
    });

    if (!existing) {
      return notFound("Data stok masuk tidak ditemukan");
    }

    if (existing.product.stok < existing.jumlah) {
      return error(
        `Tidak dapat membatalkan stok masuk ini karena stok "${existing.product.nama}" saat ini (${existing.product.stok}) lebih kecil dari jumlah stok masuk (${existing.jumlah})`,
        400
      );
    }

    await prisma.$transaction([
      prisma.stockIn.delete({ where: { id } }),
      prisma.product.update({
        where: { id: existing.productId },
        data: {
          stok: { decrement: existing.jumlah },
        },
      }),
    ]);

    return success(null, "Data stok masuk dihapus dan stok produk disesuaikan");
  } catch (err) {
    console.error("DELETE /api/stock-in/[id] error:", err);
    return error("Gagal menghapus data stok masuk", 500);
  }
}
