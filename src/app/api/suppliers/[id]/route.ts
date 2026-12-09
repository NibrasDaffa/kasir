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

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        _count: {
          select: { stockIns: true },
        },
      },
    });

    if (!supplier) {
      return notFound("Supplier tidak ditemukan");
    }

    return success(supplier);
  } catch (err) {
    console.error("GET /api/suppliers/[id] error:", err);
    return error("Gagal memuat detail supplier", 500);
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
    const existing = await prisma.supplier.findUnique({ where: { id } });

    if (!existing) {
      return notFound("Supplier tidak ditemukan");
    }

    const body = await req.json();
    const nama = body.nama?.trim();
    const kontak = body.kontak?.trim() || null;
    const alamat = body.alamat?.trim() || null;

    if (!nama) {
      return error("Nama supplier wajib diisi", 400);
    }

    const updated = await prisma.supplier.update({
      where: { id },
      data: { nama, kontak, alamat },
      include: {
        _count: {
          select: { stockIns: true },
        },
      },
    });

    return success(updated, "Supplier berhasil diperbarui");
  } catch (err) {
    console.error("PUT /api/suppliers/[id] error:", err);
    return error("Gagal memperbarui supplier", 500);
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
    const existing = await prisma.supplier.findUnique({
      where: { id },
      include: {
        _count: {
          select: { stockIns: true },
        },
      },
    });

    if (!existing) {
      return notFound("Supplier tidak ditemukan");
    }

    if (existing._count.stockIns > 0) {
      return error(
        `Supplier "${existing.nama}" tidak dapat dihapus karena memiliki ${existing._count.stockIns} riwayat stok masuk`,
        400
      );
    }

    await prisma.supplier.delete({ where: { id } });

    return success(null, "Supplier berhasil dihapus");
  } catch (err) {
    console.error("DELETE /api/suppliers/[id] error:", err);
    return error("Gagal menghapus supplier", 500);
  }
}
