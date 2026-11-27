"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Card, Meter } from "@/components/ui";

export interface SpeakingPrompt {
  title: string;
  body: string;
  taskType: string;
  bullets: string[];
  prepSec: number;
  speakSec: number;
}

type Phase = "idle" | "prep" | "recording" | "review" | "submitting";

export function SpeakingWorkspace({
  attemptId,
  prompt,
  aiEnabled,
  mockSessionId,
}: {
  attemptId: string;
  prompt: SpeakingPrompt;
  aiEnabled: boolean;
  mockSessionId?: string | null;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [prepLeft, setPrepLeft] = useState(prompt.prepSec);
  const [speakLeft, setSpeakLeft] = useState(prompt.speakSec);
  const [level, setLevel] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [dictating, setDictating] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const pendingRef = useRef<{ blob: Blob; durationSec: number } | null>(null);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => null);
      audioCtxRef.current = null;
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      recognitionRef.current?.stop();
      stopTracks();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl, stopTracks]);

  const upload = useCallback(async (blob: Blob, durationSec: number) => {
    pendingRef.current = { blob, durationSec };
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("audio", blob, "answer.webm");
      form.append("durationSec", String(durationSec));
      const res = await fetch(`/api/attempts/${attemptId}/audio`, { method: "POST", body: form });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Upload failed");
      setUploaded(true);
      pendingRef.current = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Keep this page open and retry.");
    } finally {
      setUploading(false);
    }
  }, [attemptId]);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "recording") return;
    rec.stop();
  }, []);

  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    recorderRef.current = rec;

    rec.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
      const seconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      setDuration(seconds);
      setAudioUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
      setPhase("review");
      void upload(blob, seconds);
    };

    startedAtRef.current = Date.now();
    setSpeakLeft(prompt.speakSec);
    setPhase("recording");
    rec.start(1000);
  }, [prompt.speakSec, upload]);

  const startPrep = useCallback(async () => {
    setError(null);
    setUploaded(false);
    setDuration(0);
    setAudioUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setPrepLeft(prompt.prepSec);
    setSpeakLeft(prompt.speakSec);

    if (!streamRef.current) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) sum += (v - 128) * (v - 128);
          const rms = Math.sqrt(sum / data.length);
          setLevel(Math.min(100, Math.round((rms / 64) * 100)));
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setPhase("review");
        setError("Microphone permission denied. You can type or dictate the transcript and submit without audio.");
        return;
      }
    }
    setPhase("prep");
  }, [prompt.prepSec, prompt.speakSec]);

  useEffect(() => {
    if (phase !== "prep") return;
    const id = setInterval(() => {
      const left = Math.max(0, prepLeft - 1);
      setPrepLeft(left);
      if (left === 0) {
        clearInterval(id);
        startRecording();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, prepLeft, startRecording]);

  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => {
      const left = Math.max(0, prompt.speakSec - Math.floor((Date.now() - startedAtRef.current) / 1000));
      setSpeakLeft(left);
      if (left === 0) {
        clearInterval(id);
        stopRecording();
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, prompt.speakSec, stopRecording]);

  function dictate() {
    if (dictating) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setDictating(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SR) {
      setError("Live dictation is not supported in this browser. Type the transcript or use Whisper after recording.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-CA";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const alt = event.results[i]?.[0];
        if (event.results[i]?.isFinal && alt) text += alt.transcript + " ";
      }
      if (text) setTranscript((prev) => `${prev}${prev ? " " : ""}${text.trim()}`);
    };
    rec.onerror = () => setDictating(false);
    rec.onend = () => setDictating(false);
    rec.start();
    recognitionRef.current = rec;
    setDictating(true);
  }

  async function transcribe() {
    setTranscribing(true);
    setError(null);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/transcribe`, { method: "POST" });
      const data = (await res.json()) as { transcript?: string; error?: { message?: string } };
      if (!res.ok || !data.transcript) throw new Error(data.error?.message ?? "Transcription failed");
      setTranscript(data.transcript);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transcription failed");
    } finally {
      setTranscribing(false);
    }
  }

  async function submit() {
    if (transcript.trim().length < 5) {
      setError("Add a transcript with at least a few words before submitting.");
      return;
    }
    setSubmitting(true);
    setPhase("submitting");
    setError(null);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/submit-speaking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcript.trim() }),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Grading failed");
      if (mockSessionId) router.push(`/mock/${mockSessionId}`);
      else router.refresh();
    } catch (e) {
      setPhase("review");
      setSubmitting(false);
      setError(e instanceof Error ? e.message : "Grading failed. Your recording is saved; retry.");
    }
  }

  function typeOnly() {
    setPhase("review");
    setError(null);
  }

  const busy = uploading || transcribing || submitting;

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <div className="eyebrow">Speaking · {prompt.taskType}</div>
          <h1 className="page-title" style={{ fontSize: 27 }}>{prompt.title}</h1>
          <div className="chip-row">
            <Badge tone="primary">Prep {prompt.prepSec}s</Badge>
            <Badge tone="primary">Speak {prompt.speakSec}s</Badge>
            <Badge tone={uploaded ? "success" : "neutral"}>{uploaded ? "Audio saved" : audioUrl ? "Uploading" : "No recording yet"}</Badge>
          </div>
        </div>
        <Link href={mockSessionId ? `/mock/${mockSessionId}` : "/practice/speaking"} className="btn btn-ghost btn-sm">
          Exit
        </Link>
      </div>

      <div className="workspace-grid">
        <div className="stack" style={{ gap: 14 }}>
          <Card>
            <div className="card-title" style={{ marginBottom: 8 }}>Task</div>
            <p style={{ margin: "0 0 10px", fontSize: 14.5 }}>{prompt.body}</p>
            <ul className="small" style={{ margin: 0, paddingLeft: 18, color: "var(--muted)" }}>
              {prompt.bullets.map((b) => (
                <li key={b} style={{ marginBottom: 4 }}>{b}</li>
              ))}
            </ul>
          </Card>

          <Card>
            <div className="card-head" style={{ marginBottom: 10 }}>
              <div className="card-title">Recorder</div>
              <Badge tone={phase === "recording" ? "danger" : phase === "prep" ? "warn" : "neutral"}>
                {phase === "recording" ? "Recording" : phase === "prep" ? "Prepare" : phase === "review" ? "Review" : "Idle"}
              </Badge>
            </div>

            {phase === "idle" ? (
              <div className="stack" style={{ gap: 10 }}>
                <p className="small muted" style={{ margin: 0 }}>
                  Prep {prompt.prepSec} seconds, then record for up to {prompt.speakSec} seconds. The mic is only active during the task.
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" onClick={startPrep}>Allow mic &amp; start prep</button>
                  <button className="btn btn-ghost" onClick={typeOnly}>Type transcript instead</button>
                </div>
              </div>
            ) : null}

            {phase === "prep" ? (
              <div className="stack" style={{ gap: 10 }}>
                <div className="timer" style={{ fontSize: 44 }}>{prepLeft}s</div>
                <Meter value={prompt.prepSec - prepLeft} max={prompt.prepSec} />
                <p className="small muted" style={{ margin: 0 }}>Recording starts automatically when prep ends.</p>
                <button className="btn btn-soft btn-sm" onClick={startRecording}>Start now</button>
              </div>
            ) : null}

            {phase === "recording" ? (
              <div className="stack" style={{ gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="rec-dot" aria-hidden />
                  <span className="timer" style={{ fontSize: 34 }}>{speakLeft}s left</span>
                </div>
                <div className="level-meter" aria-label="Microphone level">
                  <div style={{ width: `${level}%` }} />
                </div>
                <button className="btn btn-ghost btn-sm" onClick={stopRecording}>Stop recording</button>
              </div>
            ) : null}

            {phase === "review" || phase === "submitting" ? (
              <div className="stack" style={{ gap: 12 }}>
                {audioUrl ? <audio controls src={audioUrl} style={{ width: "100%" }} /> : null}
                {audioUrl ? (
                  <div className="small muted">
                    {duration}s recorded · {uploading ? "saving audio…" : uploaded ? "audio saved" : pendingRef.current ? "audio not saved yet" : ""}
                  </div>
                ) : (
                  <div className="small muted">No audio attached. The transcript will be graded on its own.</div>
                )}
                {error && pendingRef.current ? (
                  <button className="btn btn-ghost btn-sm" onClick={() => void upload(pendingRef.current!.blob, pendingRef.current!.durationSec)}>
                    Retry audio upload
                  </button>
                ) : null}

                <div>
                  <div className="card-head" style={{ marginBottom: 6 }}>
                    <span className="card-title" style={{ fontSize: 14 }}>Transcript</span>
                    <span className="tiny muted">Editable — fix STT mistakes</span>
                  </div>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 150 }}
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder="Type what you said, or use dictation / Whisper."
                    aria-label="Speaking transcript"
                  />
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-ghost btn-sm" onClick={dictate} disabled={dictating || busy}>
                    {dictating ? "Stop dictation" : "Dictate"}
                  </button>
                  {aiEnabled && audioUrl ? (
                    <button className="btn btn-ghost btn-sm" onClick={transcribe} disabled={transcribing || uploading}>
                      {transcribing ? "Transcribing…" : "Transcribe with Whisper"}
                    </button>
                  ) : null}
                  <button className="btn btn-ghost btn-sm" onClick={startPrep} disabled={busy}>
                    Re-record
                  </button>
                </div>

                <button className="btn btn-primary" onClick={submit} disabled={busy || transcript.trim().length < 5}>
                  {submitting ? "Grading…" : "Submit for grading"}
                </button>
              </div>
            ) : null}
          </Card>

          {error ? <div className="banner gap small">{error}</div> : null}
        </div>

        <div className="rail">
          <Card>
            <div className="card-title" style={{ marginBottom: 8 }}>Speaking targets</div>
            <div className="stack" style={{ gap: 8 }}>
              {prompt.bullets.map((b) => (
                <div key={b} className="small muted">• {b}</div>
              ))}
            </div>
            <p className="tiny muted" style={{ margin: "12px 0 0" }}>
              Target 10: full time, fewer than four fillers, two linking phrases, specific details.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: { isFinal: boolean; [index: number]: { transcript: string } } };
}
