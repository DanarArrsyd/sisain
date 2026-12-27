import { redirect } from "next/navigation";

// Sementara sampai landing page dibuat di tahap 6. Setelah itu "/" tidak boleh mengalihkan.
export default function HomePage() {
  redirect("/app");
}
