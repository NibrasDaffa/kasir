import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // ============ 1. SEED USERS ============
  const adminPassword = await bcrypt.hash('admin123', 10);
  const kasirPassword = await bcrypt.hash('kasir123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: adminPassword,
      nama: 'Administrator',
      role: 'ADMIN',
      isActive: true,
    },
  });

  const kasir = await prisma.user.upsert({
    where: { username: 'kasir' },
    update: {},
    create: {
      username: 'kasir',
      password: kasirPassword,
      nama: 'Kasir Toko',
      role: 'KASIR',
      isActive: true,
    },
  });

  console.log('✅ Users created:', admin.username, kasir.username);

  // ============ 2. SEED CATEGORIES ============
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { nama: 'Beras' },
      update: {},
      create: { nama: 'Beras', deskripsi: 'Produk beras berbagai merek' },
    }),
    prisma.category.upsert({
      where: { nama: 'Minyak Goreng' },
      update: {},
      create: { nama: 'Minyak Goreng', deskripsi: 'Minyak goreng kemasan' },
    }),
    prisma.category.upsert({
      where: { nama: 'Gula' },
      update: {},
      create: { nama: 'Gula', deskripsi: 'Gula pasir dan gula merah' },
    }),
    prisma.category.upsert({
      where: { nama: 'Tepung' },
      update: {},
      create: { nama: 'Tepung', deskripsi: 'Tepung terigu dan tepung lainnya' },
    }),
    prisma.category.upsert({
      where: { nama: 'Bumbu Dapur' },
      update: {},
      create: { nama: 'Bumbu Dapur', deskripsi: 'Bumbu masak dan rempah' },
    }),
  ]);

  console.log('✅ Categories created:', categories.length);

  // ============ 3. SEED SUPPLIERS ============
  const suppliers = await Promise.all([
    prisma.supplier.upsert({
      where: { id: 'supplier-1' },
      update: {},
      create: {
        id: 'supplier-1',
        nama: 'PT. Sumber Makmur',
        kontak: '081234567890',
        alamat: 'Jl. Industri No. 1, Jakarta',
      },
    }),
    prisma.supplier.upsert({
      where: { id: 'supplier-2' },
      update: {},
      create: {
        id: 'supplier-2',
        nama: 'CV. Jaya Abadi',
        kontak: '081987654321',
        alamat: 'Jl. Perdagangan No. 5, Bekasi',
      },
    }),
  ]);

  console.log('✅ Suppliers created:', suppliers.length);

  // ============ 4. SEED PRODUCTS ============
  const products = await Promise.all([
    prisma.product.upsert({
      where: { kode: 'BR-001' },
      update: {},
      create: {
        kode: 'BR-001',
        nama: 'Beras Premium 5kg',
        satuan: 'karung',
        hargaBeli: 65000,
        hargaJual: 75000,
        stok: 50,
        stokMinimum: 10,
        categoryId: categories[0].id, // Beras
      },
    }),
    prisma.product.upsert({
      where: { kode: 'MG-001' },
      update: {},
      create: {
        kode: 'MG-001',
        nama: 'Minyak Goreng 2L',
        satuan: 'botol',
        hargaBeli: 28000,
        hargaJual: 32000,
        stok: 30,
        stokMinimum: 5,
        categoryId: categories[1].id, // Minyak Goreng
      },
    }),
    prisma.product.upsert({
      where: { kode: 'GL-001' },
      update: {},
      create: {
        kode: 'GL-001',
        nama: 'Gula Pasir 1kg',
        satuan: 'kg',
        hargaBeli: 14000,
        hargaJual: 16000,
        stok: 40,
        stokMinimum: 10,
        categoryId: categories[2].id, // Gula
      },
    }),
    prisma.product.upsert({
      where: { kode: 'TP-001' },
      update: {},
      create: {
        kode: 'TP-001',
        nama: 'Tepung Terigu 1kg',
        satuan: 'kg',
        hargaBeli: 12000,
        hargaJual: 14000,
        stok: 25,
        stokMinimum: 5,
        categoryId: categories[3].id, // Tepung
      },
    }),
    prisma.product.upsert({
      where: { kode: 'BD-001' },
      update: {},
      create: {
        kode: 'BD-001',
        nama: 'Bawang Merah 500g',
        satuan: 'pack',
        hargaBeli: 20000,
        hargaJual: 25000,
        stok: 3, // Stok menipis (di bawah minimum 5)
        stokMinimum: 5,
        categoryId: categories[4].id, // Bumbu Dapur
      },
    }),
  ]);

  console.log('✅ Products created:', products.length);

  // ============ 5. SEED STOCK IN (Contoh Transaksi) ============
  const stockIn = await prisma.stockIn.create({
    data: {
      kode: 'SI-20261120-001',
      tanggal: new Date('2026-11-18'),
      jumlah: 100,
      hargaBeli: 65000,
      productId: products[0].id, // Beras Premium
      supplierId: suppliers[0].id, // PT. Sumber Makmur
      userId: admin.id,
      catatan: 'Pembelian rutin bulanan',
    },
  });

  console.log('✅ Stock In created:', stockIn.kode);

  // ============ 6. SEED TRANSACTION (Contoh Penjualan) ============
  const transaction = await prisma.transaction.create({
    data: {
      kode: 'TRX-20261120-001',
      tanggal: new Date('2026-11-19'),
      total: 107000,
      bayar: 120000,
      kembalian: 13000,
      userId: kasir.id,
      items: {
        create: [
          {
            productId: products[0].id, // Beras Premium
            jumlah: 1,
            hargaSatuan: 75000,
            subtotal: 75000,
          },
          {
            productId: products[1].id, // Minyak Goreng
            jumlah: 1,
            hargaSatuan: 32000,
            subtotal: 32000,
          },
        ],
      },
    },
  });

  console.log('✅ Transaction created:', transaction.kode);

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });