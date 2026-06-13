export type AnalysisResult = {
  credibility_score: number;
  misinformation_risk_score: number;
  ai_generated_probability: number;
  confidence_score: number;
  label: string;
  risk_factors: string[];
  explanation: string;

  // field tambahan dari backend
  origin: string;
  modality: string;
  content_type: string;
  method: string;
  recommendations: string[];
};

type ApiBase = string;

function getApiBaseUrl(): ApiBase {
  if (typeof window === "undefined") return "https://localhost:443/api/v1";
  const origin = window.location.origin;

  // Jika di localhost (Next.js), arahkan ke port backend FastAPI (443) dengan prefix v1
  if (origin.includes("localhost:3000")) return "https://localhost:443/api/v1";

  // FastAPI di project ini biasanya di-mount di /kaj-ai (sesuai XAMPP route)
  const basePath = window.location.pathname.startsWith("/kaj-ai") ? "/kaj-ai" : "";
  return `${origin}${basePath}/api/v1`;
}

export async function analyzeText(text: string): Promise<AnalysisResult> {
  const apiBaseUrl = getApiBaseUrl();

  // FastAPI: POST /api/v1/analyze/text
  const response = await fetch(`${apiBaseUrl}/analyze/text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      language: "id",
      source: "unknown",
    }),
  });

  if (!response.ok) {
    throw new Error(`Analisis teks gagal: ${response.status}`);
  }
  return response.json();
}

export type TrainingSamplePayload = {
  text: string;
  validity_label: "valid" | "perlu_verifikasi" | "hoaks";
  origin_label?: "asli" | "ai_generated" | "campuran" | "tidak_pasti";
  language?: string;
  source?: string;
  notes?: string;
};

export async function addTrainingSample(payload: TrainingSamplePayload): Promise<{ status: string; sample: TrainingSamplePayload }> {
  const apiBaseUrl = getApiBaseUrl();
  const response = await fetch(`${apiBaseUrl}/training/samples`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Gagal menyimpan sample: ${response.status}`);
  }
  return response.json();
}

export async function trainLocalClassifier(): Promise<any> {
  const apiBaseUrl = getApiBaseUrl();
  const response = await fetch(`${apiBaseUrl}/training/train`, { method: "POST" });
  if (!response.ok) {
    throw new Error(`Gagal training model: ${response.status}`);
  }
  return response.json();
}

export async function analyzeVideo(
  link: string,
  context: string,
  file?: File,
  token?: string
): Promise<AnalysisResult> {
  const apiBaseUrl = getApiBaseUrl();
  const formData = new FormData();
  formData.append("link", link);
  formData.append("context", context);
  if (file) formData.append("file", file);

  const response = await fetch(`${apiBaseUrl}/analyze/video`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  if (!response.ok) throw new Error(`Analisis video gagal: ${response.status}`);
  return response.json();
}

export async function analyzeFile(kind: "image" | "audio", file: File, token?: string): Promise<AnalysisResult> {
  const apiBaseUrl = getApiBaseUrl();
  const formData = new FormData();
  formData.append("file", file);

  const endpoint = kind === "image" ? `${apiBaseUrl}/analyze/image` : `${apiBaseUrl}/analyze/audio`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  if (!response.ok) throw new Error(`Analisis ${kind} gagal: ${response.status}`);
  return response.json();
}
