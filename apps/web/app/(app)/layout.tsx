import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Shell } from "@/components/shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await prisma.learnerProfile.upsert({
    where: { userId: session.user.id },
    update: {},
    create: { userId: session.user.id },
  });

  return (
    <Shell
      email={session.user.email ?? ""}
      targets={{ L: profile.targetL, R: profile.targetR, W: profile.targetW, S: profile.targetS }}
    >
      {children}
    </Shell>
  );
}
