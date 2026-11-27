import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

const PATH: Record<string, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };

export default async function HistoryDetailPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { attemptId } = await params;
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId: session.user.id },
    select: { skill: true },
  });
  if (!attempt) notFound();
  redirect(`/practice/${PATH[attempt.skill]}/${attemptId}`);
}
