import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default function RootEntryPoint() {
  const cookieStore = cookies();
  const refreshToken = cookieStore.get("smat_refresh");

  if (refreshToken && refreshToken.value) {
    redirect("/dashboard");
  }

  redirect("/login");
}
