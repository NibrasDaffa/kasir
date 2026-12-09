import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error, unauthorized } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const categoryId = searchParams.get("categoryId")?.trim() || "";

    const products = await prisma.product.findMany({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(search
          ? {
              OR: [
                { nama: { contains: search, mode: "insensitive" } },
                { kode: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        category: {
          select: {
            id: true,
            nama: true,
          },
        },
      },
      orderBy: { kode: "asc" },
    });

    const formattedProducts = products.map((product) => ({
      ...product,
      hargaBeli: Number(product.hargaBeli),
      hargaJual: Number(product.hargaJual),
    }));

    return success(formattedProducts);
  } catch (err) {
    console.error("GET /api/products error:", err);
    return error("Gagal memuat data produk", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await req.json();
    const kode = body.kode?.trim();
    const nama = body.nama?.trim();
    const satuan = body.satuan?.trim() || "pcs";
    const categoryId = body.categoryId?.trim();
    const hargaBeli = Number(body.hargaBeli);
    const hargaJual = Number(body.hargaJual);
    const stok = Number.parseInt(String(body.stok ?? "0"), 10);
    const stokMinimum = Number.parseInt(String(body.stokMinimum ?? "5"), 10);

    if (!kode || !nama || !categoryId) {
      return error("Kode, nama produk, dan kategori wajib diisi", 400);
    }

    if (Number.isNaN(hargaBeli) || Number.isNaN(hargaJual) || hargaBeli < 0 || hargaJual < 0) {
      return error("Harga beli dan harga jual harus berupa angka yang valid", 400);
    }

    if (Number.isNaN(stok) || Number.isNaN(stokMinimum) || stok < 0 || stokMinimum < 0) {
      return error("Stok dan stok minimum harus berupa angka bulat >= 0", 400);
    }

    const existingProduct = await prisma.product.findUnique({
      where: { kode },
    });

    if (existingProduct) {
      return error(`Kode produk "${kode}" sudah digunakan`, 400);
    }

    const product = await prisma.product.create({
      data: {
        kode,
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
        ...product,
        hargaBeli: Number(product.hargaBeli),
        hargaJual: Number(product.hargaJual),
      },
      "Produk berhasil ditambahkan",
      201
    );
  } catch (err) {
    console.error("POST /api/products error:", err);
    return error("Gagal menyimpan produk", 500);
  }
}
