"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  ArrowDownToLine,
  ArrowUpFromLine,
  ShoppingCart,
  FileText,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Produk", href: "/products", icon: Package },
  { name: "Kategori", href: "/categories", icon: Tags },
  { name: "Supplier", href: "/suppliers", icon: Truck },
  { name: "Stok Masuk", href: "/stock-in", icon: ArrowDownToLine },
  { name: "Stok Keluar", href: "/stock-out", icon: ArrowUpFromLine },
  { name: "Transaksi", href: "/transactions", icon: ShoppingCart },
  { name: "Laporan", href: "/reports", icon: FileText },
];

export default function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.name}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              isActive
                ? "bg-blue-50 text-blue-600"
                : "text-gray-700 hover:bg-blue-50 hover:text-blue-600"
            }`}
          >
            <Icon className="w-5 h-5" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
