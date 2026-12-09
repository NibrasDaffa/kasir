import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error, unauthorized } from "@/lib/api-response";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { nama: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return success(categories);
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return error("Gagal memuat data kategori", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await req.json();
    const nama = body.nama?.trim();
    const deskripsi = body.deskripsi?.trim() || null;

    if (!nama) {
      return error("Nama kategori wajib diisi", 400);
    }

    const existing = await prisma.category.findFirst({
      where: { nama: { equals: nama, mode: "insensitive" } },
    });

    if (existing) {
      return error(`Kategori "${nama}" sudah ada`, 400);
    }

    const category = await prisma.category.create({
      data: { nama, deskripsi },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return success(category, "Kategori berhasil ditambahkan", 201);
  } catch (err) {
    console.error("POST /api/categories error:", err);
    return error("Gagal menambahkan kategori", 500);
  }
}
