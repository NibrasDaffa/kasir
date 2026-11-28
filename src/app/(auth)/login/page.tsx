"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        username: username.trim(),
        password: password.trim(),
        redirect: false,
      });

      console.log("🔍 SignIn result:", result);

      // Cek status 200 = sukses (lebih reliable daripada cek result.error)
      if (result?.status === 200) {
        console.log("✅ Login sukses, redirecting...");
        window.location.href = "/dashboard";
      } else {
        console.error("❌ Login gagal:", result?.error);
        setError("Username atau password salah");
        setLoading(false);
      }
    } catch (err) {
      console.error("❌ Unexpected error:", err);
      setError("Terjadi kesalahan sistem");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-xl mb-4">
            <span className="text-white text-2xl font-bold">S</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">SEMBOX</h1>
          <p className="text-gray-500 mt-2 text-sm">
            Sistem Manajemen Inventaris Toko Berbasis Web
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition text-sm"
              placeholder="Masukkan username"
              required
              disabled={loading}
              autoComplete="username"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition text-sm"
              placeholder="Masukkan password"
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition duration-200 text-sm"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        {/* Demo Accounts Info */}
        <div className="mt-8 pt-6 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-3">
            Demo Accounts
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
              <span className="text-gray-600">👤 Admin</span>
              <code className="text-xs bg-white px-2 py-1 rounded border text-gray-700">
                admin / admin123
              </code>
            </div>
            <div className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
              <span className="text-gray-600">💰 Kasir</span>
              <code className="text-xs bg-white px-2 py-1 rounded border text-gray-700">
                kasir / kasir123
              </code>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <p className="text-center text-xs text-gray-400 mt-6">
        © 2026 SEMBOX — Tugas Kuliah Rekayasa Perangkat Lunak
      </p>
    </div>
  );
}