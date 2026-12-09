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
      create: { nama: 'Beras', deskripsi: 'Produk beras berbagai merek dan ukuran' },
    }),
    prisma.category.upsert({
      where: { nama: 'Minyak Goreng' },
      update: {},
      create: { nama: 'Minyak Goreng', deskripsi: 'Minyak goreng kemasan berbagai merek' },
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
      create: { nama: 'Bumbu Dapur', deskripsi: 'Bumbu masak dan rempah-rempah' },
    }),
    prisma.category.upsert({
      where: { nama: 'Mie Instan' },
      update: {},
      create: { nama: 'Mie Instan', deskripsi: 'Mie instan berbagai merek dan rasa' },
    }),
    prisma.category.upsert({
      where: { nama: 'Susu & Minuman' },
      update: {},
      create: { nama: 'Susu & Minuman', deskripsi: 'Susu kental manis, susu bubuk, dan minuman' },
    }),
    prisma.category.upsert({
      where: { nama: 'Kopi & Teh' },
      update: {},
      create: { nama: 'Kopi & Teh', deskripsi: 'Kopi bubuk, teh celup, dan minuman serbuk' },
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
    prisma.supplier.upsert({
      where: { id: 'supplier-3' },
      update: {},
      create: {
        id: 'supplier-3',
        nama: 'UD. Berkah Sentosa',
        kontak: '082112345678',
        alamat: 'Jl. Raya Bogor No. 10, Depok',
      },
    }),
  ]);

  console.log('✅ Suppliers created:', suppliers.length);

  // ============ 4. SEED PRODUCTS ============
  const products = await Promise.all([
    // BERAS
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
      where: { kode: 'BR-002' },
      update: {},
      create: {
        kode: 'BR-002',
        nama: 'Beras Medium 5kg',
        satuan: 'karung',
        hargaBeli: 58000,
        hargaJual: 65000,
        stok: 35,
        stokMinimum: 10,
        categoryId: categories[0].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'BR-003' },
      update: {},
      create: {
        kode: 'BR-003',
        nama: 'Beras Pulen 1kg',
        satuan: 'pack',
        hargaBeli: 14000,
        hargaJual: 16000,
        stok: 8,
        stokMinimum: 15,
        categoryId: categories[0].id,
      },
    }),

    // MINYAK GORENG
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
        stokMinimum: 10,
        categoryId: categories[1].id, // Minyak Goreng
      },
    }),
    prisma.product.upsert({
      where: { kode: 'MG-002' },
      update: {},
      create: {
        kode: 'MG-002',
        nama: 'Minyak Goreng 1L',
        satuan: 'botol',
        hargaBeli: 15000,
        hargaJual: 18000,
        stok: 45,
        stokMinimum: 15,
        categoryId: categories[1].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'MG-003' },
      update: {},
      create: {
        kode: 'MG-003',
        nama: 'Minyak Goreng 500ml',
        satuan: 'botol',
        hargaBeli: 8000,
        hargaJual: 10000,
        stok: 60,
        stokMinimum: 20,
        categoryId: categories[1].id,
      },
    }),

    // GULA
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
        stokMinimum: 15,
        categoryId: categories[2].id, // Gula
      },
    }),
    prisma.product.upsert({
      where: { kode: 'GL-002' },
      update: {},
      create: {
        kode: 'GL-002',
        nama: 'Gula Pasir 500g',
        satuan: 'pack',
        hargaBeli: 7500,
        hargaJual: 9000,
        stok: 55,
        stokMinimum: 20,
        categoryId: categories[2].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'GL-003' },
      update: {},
      create: {
        kode: 'GL-003',
        nama: 'Gula Merah 250g',
        satuan: 'pack',
        hargaBeli: 6000,
        hargaJual: 8000,
        stok: 25,
        stokMinimum: 10,
        categoryId: categories[2].id,
      },
    }),

    // TEPUNG
    prisma.product.upsert({
      where: { kode: 'TP-001' },
      update: {},
      create: {
        kode: 'TP-001',
        nama: 'Tepung Terigu 1kg',
        satuan: 'kg',
        hargaBeli: 12000,
        hargaJual: 14000,
        stok: 3,
        stokMinimum: 10,
        categoryId: categories[3].id, // Tepung
      },
    }),
    prisma.product.upsert({
      where: { kode: 'TP-002' },
      update: {},
      create: {
        kode: 'TP-002',
        nama: 'Tepung Terigu 500g',
        satuan: 'pack',
        hargaBeli: 6500,
        hargaJual: 8000,
        stok: 42,
        stokMinimum: 15,
        categoryId: categories[3].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'TP-003' },
      update: {},
      create: {
        kode: 'TP-003',
        nama: 'Tepung Beras 500g',
        satuan: 'pack',
        hargaBeli: 7000,
        hargaJual: 9000,
        stok: 28,
        stokMinimum: 10,
        categoryId: categories[3].id,
      },
    }),

    // BUMBU DAPUR
    prisma.product.upsert({
      where: { kode: 'BD-001' },
      update: {},
      create: {
        kode: 'BD-001',
        nama: 'Bawang Merah 500g',
        satuan: 'pack',
        hargaBeli: 20000,
        hargaJual: 25000,
        stok: 3,
        stokMinimum: 5,
        categoryId: categories[4].id, // Bumbu Dapur
      },
    }),
    prisma.product.upsert({
      where: { kode: 'BD-002' },
      update: {},
      create: {
        kode: 'BD-002',
        nama: 'Bawang Putih 250g',
        satuan: 'pack',
        hargaBeli: 15000,
        hargaJual: 18000,
        stok: 12,
        stokMinimum: 8,
        categoryId: categories[4].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'BD-003' },
      update: {},
      create: {
        kode: 'BD-003',
        nama: 'Cabai Merah 250g',
        satuan: 'pack',
        hargaBeli: 18000,
        hargaJual: 22000,
        stok: 7,
        stokMinimum: 5,
        categoryId: categories[4].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'BD-004' },
      update: {},
      create: {
        kode: 'BD-004',
        nama: 'Garam 500g',
        satuan: 'pack',
        hargaBeli: 3500,
        hargaJual: 5000,
        stok: 80,
        stokMinimum: 25,
        categoryId: categories[4].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'BD-005' },
      update: {},
      create: {
        kode: 'BD-005',
        nama: 'Merica Bubuk 100g',
        satuan: 'pack',
        hargaBeli: 8000,
        hargaJual: 11000,
        stok: 35,
        stokMinimum: 10,
        categoryId: categories[4].id,
      },
    }),

    // MIE INSTAN
    prisma.product.upsert({
      where: { kode: 'MI-001' },
      update: {},
      create: {
        kode: 'MI-001',
        nama: 'Mie Goreng Original',
        satuan: 'pcs',
        hargaBeli: 3000,
        hargaJual: 4000,
        stok: 120,
        stokMinimum: 50,
        categoryId: categories[5].id, // Mie Instan
      },
    }),
    prisma.product.upsert({
      where: { kode: 'MI-002' },
      update: {},
      create: {
        kode: 'MI-002',
        nama: 'Mie Kuah Ayam Bawang',
        satuan: 'pcs',
        hargaBeli: 3000,
        hargaJual: 4000,
        stok: 95,
        stokMinimum: 50,
        categoryId: categories[5].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'MI-003' },
      update: {},
      create: {
        kode: 'MI-003',
        nama: 'Mie Goreng Pedas',
        satuan: 'pcs',
        hargaBeli: 3200,
        hargaJual: 4500,
        stok: 88,
        stokMinimum: 40,
        categoryId: categories[5].id,
      },
    }),

    // SUSU & MINUMAN
    prisma.product.upsert({
      where: { kode: 'SM-001' },
      update: {},
      create: {
        kode: 'SM-001',
        nama: 'Susu Kental Manis 370g',
        satuan: 'kaleng',
        hargaBeli: 22000,
        hargaJual: 26000,
        stok: 25,
        stokMinimum: 10,
        categoryId: categories[6].id, // Susu & Minuman
      },
    }),
    prisma.product.upsert({
      where: { kode: 'SM-002' },
      update: {},
      create: {
        kode: 'SM-002',
        nama: 'Susu Bubuk 400g',
        satuan: 'pack',
        hargaBeli: 45000,
        hargaJual: 52000,
        stok: 18,
        stokMinimum: 8,
        categoryId: categories[6].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'SM-003' },
      update: {},
      create: {
        kode: 'SM-003',
        nama: 'Susu UHT 1L',
        satuan: 'kotak',
        hargaBeli: 18000,
        hargaJual: 21000,
        stok: 32,
        stokMinimum: 12,
        categoryId: categories[6].id,
      },
    }),

    // KOPI & TEH
    prisma.product.upsert({
      where: { kode: 'KT-001' },
      update: {},
      create: {
        kode: 'KT-001',
        nama: 'Kopi Bubuk 200g',
        satuan: 'pack',
        hargaBeli: 15000,
        hargaJual: 18000,
        stok: 28,
        stokMinimum: 10,
        categoryId: categories[7].id, // Kopi & Teh
      },
    }),
    prisma.product.upsert({
      where: { kode: 'KT-002' },
      update: {},
      create: {
        kode: 'KT-002',
        nama: 'Teh Celup 25 sachet',
        satuan: 'pack',
        hargaBeli: 8000,
        hargaJual: 10000,
        stok: 45,
        stokMinimum: 15,
        categoryId: categories[7].id,
      },
    }),
    prisma.product.upsert({
      where: { kode: 'KT-003' },
      update: {},
      create: {
        kode: 'KT-003',
        nama: 'Teh Bubuk 500g',
        satuan: 'pack',
        hargaBeli: 25000,
        hargaJual: 30000,
        stok: 22,
        stokMinimum: 8,
        categoryId: categories[7].id,
      },
    }),
  ]);

  console.log('✅ Products created:', products.length);

  // ============ 5. SEED STOCK IN (Contoh Transaksi) ============
  const stockIn = await prisma.stockIn.upsert({
    where: { kode: 'SI-20261120-001' },
    update: {},
    create: {
      kode: 'SI-20261120-001',
      tanggal: new Date('2026-11-18'),
      jumlah: 100,
      hargaBeli: 65000,
      productId: products[0].id, // Beras Premium 5kg
      supplierId: suppliers[0].id, // PT. Sumber Makmur
      userId: admin.id,
      catatan: 'Pembelian rutin bulanan',
    },
  });

  console.log('✅ Stock In created:', stockIn.kode);

  // ============ 6. SEED TRANSACTION (Contoh Penjualan) ============
  const transaction = await prisma.transaction.upsert({
    where: { kode: 'TRX-20261120-001' },
    update: {},
    create: {
      kode: 'TRX-20261120-001',
      tanggal: new Date('2026-11-19'),
      total: 107000,
      bayar: 120000,
      kembalian: 13000,
      userId: kasir.id,
      items: {
        create: [
          {
            productId: products[0].id, // Beras Premium 5kg
            jumlah: 1,
            hargaSatuan: 75000,
            subtotal: 75000,
          },
          {
            productId: products[3].id, // Minyak Goreng 2L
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
  console.log('\n📊 Summary:');
  console.log(`   - Users: 2 (Admin, Kasir)`);
  console.log(`   - Categories: ${categories.length}`);
  console.log(`   - Suppliers: ${suppliers.length}`);
  console.log(`   - Products: ${products.length}`);
  console.log(`   - Stock In: 1`);
  console.log(`   - Transactions: 1`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });