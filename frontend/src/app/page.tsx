import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import ExecutiveLandingPage from "@/components/ExecutiveLandingPage";

export default async function RootEntryPoint() {
  const { userId } = await auth();

  if (userId) {
    redirect("/dashboard");
  }

  return <ExecutiveLandingPage />;
}
