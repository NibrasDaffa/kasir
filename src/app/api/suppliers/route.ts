import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error, unauthorized } from "@/lib/api-response";

export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { nama: "asc" },
      include: {
        _count: {
          select: { stockIns: true },
        },
      },
    });

    return success(suppliers);
  } catch (err) {
    console.error("GET /api/suppliers error:", err);
    return error("Gagal memuat data supplier", 500);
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
    const kontak = body.kontak?.trim() || null;
    const alamat = body.alamat?.trim() || null;

    if (!nama) {
      return error("Nama supplier wajib diisi", 400);
    }

    const supplier = await prisma.supplier.create({
      data: { nama, kontak, alamat },
      include: {
        _count: {
          select: { stockIns: true },
        },
      },
    });

    return success(supplier, "Supplier berhasil ditambahkan", 201);
  } catch (err) {
    console.error("POST /api/suppliers error:", err);
    return error("Gagal menambahkan supplier", 500);
  }
}
