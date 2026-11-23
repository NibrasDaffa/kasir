import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Dashboard SEMBOX</h1>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-lg">
            Selamat datang, <span className="font-semibold">{session.user.name}</span>!
          </p>
          <p className="text-gray-600 mt-2">
            Role: <span className="font-semibold">{session.user.role}</span>
          </p>
          <p className="text-gray-600">
            Username: {session.user.username}
          </p>
        </div>
      </div>
    </div>
  );
}