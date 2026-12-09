import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error, notFound, unauthorized } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    if (!product) {
      return notFound("Produk tidak ditemukan");
    }

    return success({
      ...product,
      hargaBeli: Number(product.hargaBeli),
      hargaJual: Number(product.hargaJual),
    });
  } catch (err) {
    console.error("GET /api/products/[id] error:", err);
    return error("Gagal memuat detail produk", 500);
  }
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await ctx.params;
    const existing = await prisma.product.findUnique({ where: { id } });

    if (!existing) {
      return notFound("Produk tidak ditemukan");
    }

    const body = await req.json();
    const nama = body.nama?.trim();
    const satuan = body.satuan?.trim() || existing.satuan;
    const categoryId = body.categoryId?.trim();
    const hargaBeli = Number(body.hargaBeli);
    const hargaJual = Number(body.hargaJual);
    const stok = Number.parseInt(String(body.stok ?? existing.stok), 10);
    const stokMinimum = Number.parseInt(
      String(body.stokMinimum ?? existing.stokMinimum),
      10
    );

    if (!nama || !categoryId) {
      return error("Nama produk dan kategori wajib diisi", 400);
    }

    if (Number.isNaN(hargaBeli) || Number.isNaN(hargaJual) || hargaBeli < 0 || hargaJual < 0) {
      return error("Harga beli dan harga jual harus berupa angka yang valid", 400);
    }

    if (Number.isNaN(stok) || Number.isNaN(stokMinimum) || stok < 0 || stokMinimum < 0) {
      return error("Stok dan stok minimum harus berupa angka bulat >= 0", 400);
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        nama,
        satuan,
        hargaBeli,
        hargaJual,
        stok,
        stokMinimum,
        categoryId,
      },
      include: {
        category: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
    });

    return success(
      {
        ...updated,
        hargaBeli: Number(updated.hargaBeli),
        hargaJual: Number(updated.hargaJual),
      },
      "Produk berhasil diperbarui"
    );
  } catch (err) {
    console.error("PUT /api/products/[id] error:", err);
    return error("Gagal memperbarui produk", 500);
  }
}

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
    const existing = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            stockIns: true,
            stockOuts: true,
            transactionItems: true,
          },
        },
      },
    });

    if (!existing) {
      return notFound("Produk tidak ditemukan");
    }

    const hasHistory =
      existing._count.stockIns > 0 ||
      existing._count.stockOuts > 0 ||
      existing._count.transactionItems > 0;

    if (hasHistory) {
      return error(
        "Produk tidak dapat dihapus karena sudah memiliki riwayat stok atau transaksi",
        400
      );
    }

    await prisma.product.delete({ where: { id } });

    return success(null, "Produk berhasil dihapus");
  } catch (err) {
    console.error("DELETE /api/products/[id] error:", err);
    return error("Gagal menghapus produk", 500);
  }
}
