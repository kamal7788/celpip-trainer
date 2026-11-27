import NextAuth from "next-auth";
import { redirect } from "next/navigation";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@celpip/db";

const ALLOWED_EMAIL = process.env.ALLOWED_EMAIL ?? "learner@celpip.local";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Passcode",
      credentials: { passcode: { label: "Passcode", type: "password" } },
      authorize: async (credentials) => {
        const expected = process.env.DEV_PASSCODE;
        if (!expected) return null;
        if (typeof credentials?.passcode !== "string" || credentials.passcode !== expected) return null;

        const user = await prisma.user.upsert({
          where: { email: ALLOWED_EMAIL },
          update: {},
          create: {
            email: ALLOWED_EMAIL,
            name: "Learner",
            profile: { create: {} },
          },
        });

        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    session: async ({ session, token }) => {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

export async function requireUser(): Promise<{ id: string; email: string } | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return { id: session.user.id, email: session.user.email ?? "" };
}

export async function requirePageUser(): Promise<{ id: string; email: string }> {
  const user = await requireUser();
  if (!user) redirect("/login");
  return user;
}
