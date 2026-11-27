import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, PageHead } from "@/components/ui";
import { TargetEditor } from "@/components/target-editor";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requirePageUser();
  const userId = user.id;

  const profile = await prisma.learnerProfile.findUnique({ where: { userId } });
  const aiReady = Boolean(process.env.OPENAI_API_KEY);
  const model = process.env.LLM_TEXT_MODEL ?? "gpt-4o";

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead eyebrow="Settings" title="Instance settings" sub="Private, single-user. Nothing here is shared." />

      <TargetEditor
        targets={{
          L: profile?.targetL ?? 10,
          R: profile?.targetR ?? 10,
          W: profile?.targetW ?? 12,
          S: profile?.targetS ?? 10,
        }}
      />

      <div className="grid grid-2">
        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">AI rater</div>
              <p className="card-sub">Rubric grading uses an OpenAI-compatible chat completion.</p>
            </div>
            <Badge tone={aiReady ? "success" : "warn"}>{aiReady ? "Connected" : "Heuristic mode"}</Badge>
          </div>
          <div className="stack small" style={{ gap: 6 }}>
            <div>
              <span className="muted">Model:</span> <code>{model}</code>
            </div>
            <div>
              <span className="muted">Key source:</span> <code>OPENAI_API_KEY</code> in the environment
            </div>
            {!aiReady ? (
              <p className="muted" style={{ margin: "8px 0 0" }}>
                Without a key, grading falls back to deterministic heuristics. The checklist, W12 caps, bands, issues, and
                drills still work; quote-level feedback is limited.
              </p>
            ) : null}
          </div>
        </Card>

        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">Account</div>
              <p className="card-sub">One allowlisted learner.</p>
            </div>
            <Badge tone="neutral">Private</Badge>
          </div>
          <div className="stack small" style={{ gap: 6 }}>
            <div>
              <span className="muted">Signed in as:</span> {user.email}
            </div>
            <div>
              <span className="muted">Auth:</span> passcode (<code>DEV_PASSCODE</code>)
            </div>
            <div>
              <span className="muted">Data:</span> local Postgres, attempts and grades stored per user
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
