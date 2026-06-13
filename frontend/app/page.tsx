"use client";

import { FileAudio, FileImage, Newspaper, ScanSearch, Video } from "lucide-react";
import { useMemo, useState } from "react";

import { ScoreGauge } from "@/components/ScoreGauge";
import {
  AnalysisResult,
  addTrainingSample,
  analyzeFile,
  analyzeText,
  analyzeVideo,
  trainLocalClassifier,
  TrainingSamplePayload,
} from "@/lib/api";

type Mode = "text" | "image" | "audio" | "video";
type ValidityLabel = "valid" | "perlu_verifikasi" | "hoaks";
type OriginLabel = "asli" | "ai_generated" | "campuran" | "tidak_pasti";

export default function Home() {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("Viral sebelum dihapus, klaim ini tanpa bukti dan membuat warga panik.");
  const [videoLink, setVideoLink] = useState("");
  const [videoContext, setVideoContext] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runAnalysis() {
    setLoading(true);
    setError("");
    try {
      let nextResult: any;
      if (mode === "text") nextResult = await analyzeText(text);
      else if (mode === "video") nextResult = await analyzeVideo(videoLink, videoContext, file || undefined);
      else nextResult = file ? await analyzeFile(mode, file) : null;

      if (!nextResult) throw new Error("Pilih file terlebih dahulu");
      setResult(nextResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analisis gagal");
    } finally {
      setLoading(false);
    }
  }

  // ===== Training UI =====
  const [trainingText, setTrainingText] = useState("");
  const [trainingValidity, setTrainingValidity] = useState<ValidityLabel>("valid");
  const [trainingOrigin, setTrainingOrigin] = useState<OriginLabel>("asli");
  const [trainingLanguage, setTrainingLanguage] = useState("id");
  const [trainingSource, setTrainingSource] = useState("manual");
  const [trainingNotes, setTrainingNotes] = useState("");
  const [trainingBusy, setTrainingBusy] = useState(false);
  const [trainingError, setTrainingError] = useState("");

  const [testInput, setTestInput] = useState("");
  const [testBusy, setTestBusy] = useState(false);
  const [testError, setTestError] = useState("");
  const [testOutput, setTestOutput] = useState<any>(null);

  const trainingPayload: TrainingSamplePayload = useMemo(() => {
    return {
      text: trainingText,
      validity_label: trainingValidity,
      origin_label: trainingOrigin,
      language: trainingLanguage,
      source: trainingSource,
      notes: trainingNotes,
    };
  }, [trainingText, trainingValidity, trainingOrigin, trainingLanguage, trainingSource, trainingNotes]);

  function formatFetchError(err: unknown, fallback: string) {
    if (err instanceof Error) {
      const msg = err.message || "";
      if (msg.toLowerCase().includes("failed to fetch")) {
        return "Gagal menghubungi server (Failed to fetch). Cek URL/port backend dan pastikan endpoint aktif.";
      }
      return msg || fallback;
    }
    return fallback;
  }

  async function saveTrainingSample() {
    setTrainingBusy(true);
    setTrainingError("");
    try {
      if (!trainingText.trim()) throw new Error("Dataset kosong: text dataset tidak boleh kosong.");
      const res = await addTrainingSample(trainingPayload);
      // keep sample in UI; just reset input for convenience
      setTrainingText("");
      setTrainingNotes("");
      return res;
    } catch (e) {
      setTrainingError(formatFetchError(e, "Gagal menyimpan sample."));
    } finally {
      setTrainingBusy(false);
    }
  }

  async function trainModel() {
    setTrainingBusy(true);
    setTrainingError("");
    try {
      await trainLocalClassifier();
    } catch (e) {
      setTrainingError(formatFetchError(e, "Gagal training model."));
    } finally {
      setTrainingBusy(false);
    }
  }

  async function testModel() {
    setTestBusy(true);
    setTestError("");
    try {
      if (!testInput.trim()) throw new Error("Input uji kosong: teks untuk diuji tidak boleh kosong.");
      if (testInput.trim().length < 10) throw new Error("Input uji terlalu pendek: minimal 10 karakter.");
      const res = await analyzeText(testInput);
      setTestOutput(res);
    } catch (e) {
      setTestError(formatFetchError(e, "Gagal uji model."));
      setTestOutput(null);
    } finally {
      setTestBusy(false);
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <h1 className="brand">KAJ AI</h1>
        <p className="muted">Platform deteksi misinformasi multimodal untuk teks, gambar, dan audio.</p>
        <p className="muted" style={{ marginTop: 10 }}>Training ini menggunakan endpoint backend FastAPI.</p>
      </aside>

      <section className="main">
        <div className="toolbar">
          <div className="tabs" role="tablist">
            <button className={`tab ${mode === "text" ? "active" : ""}`} onClick={() => setMode("text")}>
              <Newspaper size={16} /> Teks
            </button>
            <button className={`tab ${mode === "image" ? "active" : ""}`} onClick={() => setMode("image")}>
              <FileImage size={16} /> Gambar
            </button>
            <button className={`tab ${mode === "audio" ? "active" : ""}`} onClick={() => setMode("audio")}>
              <FileAudio size={16} /> Audio
            </button>
            <button className={`tab ${mode === "video" ? "active" : ""}`} onClick={() => setMode("video")}>
              <Video size={16} /> Video
            </button>
          </div>
        </div>

        <div className="workspace">
          <section className="panel">
            {mode === "text" ? (
              <textarea value={text} onChange={(event) => setText(event.target.value)} aria-label="Teks untuk dianalisis" />
            ) : mode === "video" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <input
                  type="text"
                  placeholder="Link Video"
                  value={videoLink}
                  onChange={(e) => setVideoLink(e.target.value)}
                  className="w-full p-2 border rounded"
                />
                <textarea
                  placeholder="Caption/Transkrip"
                  value={videoContext}
                  onChange={(e) => setVideoContext(e.target.value)}
                  className="w-full p-2 border rounded"
                />
                <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </div>
            ) : (
              <input
                className="fileInput"
                type="file"
                accept={mode === "image" ? "image/*" : "audio/*"}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            )}
            <button className="primary" onClick={runAnalysis} disabled={loading}>
              <ScanSearch size={18} />
              {loading ? "Menganalisis" : "Analisis"}
            </button>
            {error ? <p className="muted">{error}</p> : null}
          </section>

          <aside className="panel">
            {result ? (
              <>
                {/* Backend response shape differs; keep gauges best-effort */}
                {"credibility_score" in (result as any) ? (
                  <ScoreGauge label="Credibility Score" value={(result as any).credibility_score} tone="good" />
                ) : null}
                {"misinformation_risk_score" in (result as any) ? (
                  <ScoreGauge label="Misinformation Risk" value={(result as any).misinformation_risk_score} tone="risk" />
                ) : null}
                {"ai_generated_probability" in (result as any) ? (
                  <ScoreGauge label="AI Generated Probability" value={(result as any).ai_generated_probability} tone="warn" />
                ) : null}

                <div className="result-meta" style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
                  {"label" in (result as any) ? (
                    <p><strong>Analisis:</strong> {(result as any).label.toUpperCase()}</p>
                  ) : null}
                  {"model_notes" in (result as any) ? (
                    <p><strong>Model Notes:</strong> {Array.isArray((result as any).model_notes) ? (result as any).model_notes.join(" | ") : (result as any).model_notes}</p>
                  ) : null}
                  {"explanation" in (result as any) ? <p><strong>Penjelasan:</strong> {(result as any).explanation}</p> : null}
                </div>
              </>
            ) : (
              <div className="empty">Hasil analisis akan tampil di sini.</div>
            )}
          </aside>
        </div>

        <div className="workspace" style={{ marginTop: 18 }}>
          <section className="panel">
            <h3 style={{ marginTop: 0 }}>Pelatihan Dataset &amp; Uji Model (Teks)</h3>

            <textarea
              value={trainingText}
              onChange={(e) => setTrainingText(e.target.value)}
              placeholder="Masukkan teks untuk dijadikan dataset pelatihan..."
              aria-label="Dataset training text"
            />

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
              <label style={{ flex: "1 1 160px" }}>
                Validity Label
                <select value={trainingValidity} onChange={(e) => setTrainingValidity(e.target.value as ValidityLabel)}>
                  <option value="valid">valid</option>
                  <option value="perlu_verifikasi">perlu_verifikasi</option>
                  <option value="hoaks">hoaks</option>
                </select>
              </label>

              <label style={{ flex: "1 1 160px" }}>
                Origin Label
                <select value={trainingOrigin} onChange={(e) => setTrainingOrigin(e.target.value as OriginLabel)}>
                  <option value="asli">asli</option>
                  <option value="ai_generated">ai_generated</option>
                  <option value="campuran">campuran</option>
                  <option value="tidak_pasti">tidak_pasti</option>
                </select>
              </label>

              <label style={{ flex: "1 1 120px" }}>
                Language
                <input value={trainingLanguage} onChange={(e) => setTrainingLanguage(e.target.value)} />
              </label>

              <label style={{ flex: "1 1 160px" }}>
                Source
                <input value={trainingSource} onChange={(e) => setTrainingSource(e.target.value)} />
              </label>
            </div>

            <label style={{ display: "block", marginTop: 12 }}>
              Notes (opsional)
              <textarea
                value={trainingNotes}
                onChange={(e) => setTrainingNotes(e.target.value)}
                placeholder="Catatan tambahan untuk sample ini..."
                style={{ width: "100%", minHeight: 80, marginTop: 6 }}
              />
            </label>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
              <button
                className="primary"
                onClick={saveTrainingSample}
                disabled={trainingBusy}
                style={{ minWidth: 220 }}
              >
                {trainingBusy ? "Menyimpan..." : "Simpan ke Dataset"}
              </button>

              <button
                className="secondary"
                onClick={trainModel}
                disabled={trainingBusy}
                style={{ minWidth: 220 }}
              >
                {trainingBusy ? "Training..." : "Train Model Lokal"}
              </button>
            </div>

            {trainingError ? <p className="muted" style={{ marginTop: 10 }}>{trainingError}</p> : null}

            <div style={{ marginTop: 18, paddingTop: 12, borderTop: "1px solid #eaeaea" }}>
              <h4 style={{ marginTop: 0 }}>Uji Model (Teks)</h4>

              <textarea
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Masukkan teks untuk diuji..."
                aria-label="Input uji model"
              />

              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
                <button
                  className="primary"
                  onClick={testModel}
                  disabled={testBusy}
                  style={{ minWidth: 220 }}
                >
                  {testBusy ? "Menguji..." : "Uji Model"}
                </button>
              </div>

              {testError ? <p className="muted" style={{ marginTop: 10 }}>{testError}</p> : null}

              {testOutput ? (
                <div style={{ marginTop: 12 }}>
                  {testOutput.explanation ? (
                    <p><strong>Penjelasan:</strong> {testOutput.explanation}</p>
                  ) : null}

                  {testOutput.model_notes ? (
                    <p>
                      <strong>Model Notes:</strong>
                      {Array.isArray(testOutput.model_notes)
                        ? testOutput.model_notes.join(" | ")
                        : testOutput.model_notes}
                    </p>
                  ) : null}

                  {testOutput.validity_label ? (
                    <p><strong>Hasil:</strong> {testOutput.validity_label}</p>
                  ) : null}

                  {/* Evidence (opsional) */}
                  {Array.isArray(testOutput.evidence) ? (
                    <div style={{ marginTop: 10 }}>
                      <h5 style={{ marginBottom: 6 }}>Evidence</h5>
                      <ul style={{ paddingLeft: 18 }}>
                        {testOutput.evidence.map((ev: any, idx: number) => (
                          <li key={idx}>
                            <strong>{ev.title}:</strong> {ev.detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

