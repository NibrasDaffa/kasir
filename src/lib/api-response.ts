import { NextResponse } from "next/server";

export const success = (data: any, message = "Berhasil", status = 200) => {
  return NextResponse.json({ success: true, message, data }, { status });
};

export const error = (message = "Terjadi kesalahan", status = 400) => {
  return NextResponse.json({ success: false, message }, { status });
};

export const notFound = (message = "Data tidak ditemukan") => {
  return NextResponse.json({ success: false, message }, { status: 404 });
};

export const unauthorized = (message = "Tidak terautentikasi") => {
  return NextResponse.json({ success: false, message }, { status: 401 });
};