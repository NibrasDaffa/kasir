import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      username: string;
      role: "ADMIN" | "KASIR";
    };
  }

  interface User {
    id: string;
    name: string;
    username: string;
    role: "ADMIN" | "KASIR";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role: "ADMIN" | "KASIR";
    username: string;
  }
}