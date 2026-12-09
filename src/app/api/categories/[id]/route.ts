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

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      return notFound("Kategori tidak ditemukan");
    }

    return success(category);
  } catch (err) {
    console.error("GET /api/categories/[id] error:", err);
    return error("Gagal memuat detail kategori", 500);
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
    const existing = await prisma.category.findUnique({ where: { id } });

    if (!existing) {
      return notFound("Kategori tidak ditemukan");
    }

    const body = await req.json();
    const nama = body.nama?.trim();
    const deskripsi = body.deskripsi?.trim() || null;

    if (!nama) {
      return error("Nama kategori wajib diisi", 400);
    }

    const duplicate = await prisma.category.findFirst({
      where: {
        nama: { equals: nama, mode: "insensitive" },
        NOT: { id },
      },
    });

    if (duplicate) {
      return error(`Kategori "${nama}" sudah ada`, 400);
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { nama, deskripsi },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return success(updated, "Kategori berhasil diperbarui");
  } catch (err) {
    console.error("PUT /api/categories/[id] error:", err);
    return error("Gagal memperbarui kategori", 500);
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
    const existing = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!existing) {
      return notFound("Kategori tidak ditemukan");
    }

    if (existing._count.products > 0) {
      return error(
        `Kategori "${existing.nama}" tidak dapat dihapus karena masih digunakan oleh ${existing._count.products} produk`,
        400
      );
    }

    await prisma.category.delete({ where: { id } });

    return success(null, "Kategori berhasil dihapus");
  } catch (err) {
    console.error("DELETE /api/categories/[id] error:", err);
    return error("Gagal menghapus kategori", 500);
  }
}
