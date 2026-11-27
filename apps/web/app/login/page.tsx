import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.id) redirect("/dashboard");

  return (
    <div className="login-shell">
      <section className="login-brand">
        <div>
          <div className="eyebrow">Private CELPIP trainer</div>
          <h1 style={{ marginTop: 10 }}>
            Aim at
            <br />
            10 · 10 · 12 · 10.
          </h1>
          <p style={{ marginTop: 14 }}>
            Rubric-graded writing, audio-graded speaking, and a progress map that shows exactly which dimension is
            holding the score back.
          </p>
          <div className="login-target" style={{ marginTop: 22 }}>
            <span>L 10</span>
            <span>R 10</span>
            <span>W 12</span>
            <span>S 10</span>
          </div>
        </div>
        <ul className="login-list" style={{ padding: 0, margin: 0 }}>
          <li>
            <b>01</b> Writing Task 1 and Task 2 with strict W12 gates
          </li>
          <li>
            <b>02</b> Context-aware feedback: your past issues feed every grade
          </li>
          <li>
            <b>03</b> One drill after every attempt, tracked over time
          </li>
        </ul>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="eyebrow">Sign in</div>
          <h2 style={{ fontSize: 26, margin: "8px 0 6px" }}>Welcome back</h2>
          <p className="small muted" style={{ marginTop: 0 }}>
            This instance is locked to one learner.
          </p>
          <div style={{ marginTop: 22 }}>
            <LoginForm />
          </div>
        </div>
      </section>
    </div>
  );
}
