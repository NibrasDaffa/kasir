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
    const existing = await prisma.stockOut.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Data stok keluar tidak ditemukan");
    }

    await prisma.$transaction([
      prisma.stockOut.delete({ where: { id } }),
      prisma.product.update({
        where: { id: existing.productId },
        data: {
          stok: { increment: existing.jumlah },
        },
      }),
    ]);

    return success(null, "Data stok keluar dihapus dan stok produk dikembalikan");
  } catch (err) {
    console.error("DELETE /api/stock-out/[id] error:", err);
    return error("Gagal menghapus data stok keluar", 500);
  }
}
