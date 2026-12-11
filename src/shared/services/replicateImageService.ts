const REPLICATE_API = "https://api.replicate.com/v1";
/** Generates and edits, and outputs a transparent background itself. */
const DESIGN_MODEL = "openai/gpt-image-2.5-flare";

/** Replicate holds the create request open this long before answering "processing". */
const SYNC_WAIT_SECONDS = 60;
const POLL_INTERVAL_MS = 1_000;
/** Matches the route's generation deadline, so polling never outlives the request. */
const PREDICTION_DEADLINE_MS = 100_000;
const MAX_RATE_LIMIT_RETRIES = 2;

export type ReferenceImageT = {
  bytes: ArrayBuffer;
  mimeType: string;
};

type UploadedFileT = {
  id: string;
  urls: { get: string };
};

type PredictionT = {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: string[] | string | null;
  error?: string | null;
  urls?: { get?: string };
};

function getToken(): string {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) {
    throw new Error("REPLICATE_API_TOKEN environment variable is not set");
  }
  return token;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function readPrediction(response: Response): Promise<PredictionT> {
  if (!response.ok) {
    throw new Error(`Replicate request failed with status ${response.status}: ${await response.text()}`);
  }
  return (await response.json()) as PredictionT;
}

/** Create the prediction; a 429 creates nothing, so only that is retried. */
async function createPrediction(
  token: string,
  model: string,
  input: Record<string, unknown>,
): Promise<PredictionT> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${REPLICATE_API}/models/${model}/predictions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: `wait=${SYNC_WAIT_SECONDS}`,
      },
      body: JSON.stringify({ input }),
    });
    if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
      await sleep(POLL_INTERVAL_MS * 2 ** attempt);
      continue;
    }
    return readPrediction(response);
  }
}

async function waitForPrediction(token: string, prediction: PredictionT): Promise<PredictionT> {
  const deadline = Date.now() + PREDICTION_DEADLINE_MS;
  let current = prediction;
  while (current.status === "starting" || current.status === "processing") {
    if (Date.now() > deadline) {
      throw new Error(`Replicate prediction ${current.id} did not finish in time`);
    }
    await sleep(POLL_INTERVAL_MS);
    const getUrl = current.urls?.get ?? `${REPLICATE_API}/predictions/${current.id}`;
    current = await readPrediction(await fetch(getUrl, { headers: { Authorization: `Bearer ${token}` } }));
  }
  return current;
}

/** Run a model to completion and return the URL of its (first) output image. */
async function runModel(token: string, model: string, input: Record<string, unknown>): Promise<string> {
  const prediction = await waitForPrediction(token, await createPrediction(token, model, input));

  if (prediction.status !== "succeeded") {
    throw new Error(`Replicate prediction ${prediction.status}: ${prediction.error ?? "no error given"}`);
  }

  const outputUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
  if (!outputUrl) {
    throw new Error(`No image found in the ${model} response`);
  }
  return outputUrl;
}

/**
 * Upload the reference photo to Replicate's file store, so a photo of up to
 * 10 MB never travels inline in the prediction request.
 */
async function uploadReferenceImage(token: string, reference: ReferenceImageT): Promise<UploadedFileT> {
  const form = new FormData();
  form.append("content", new Blob([reference.bytes], { type: reference.mimeType }), "reference");
  const response = await fetch(`${REPLICATE_API}/files`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!response.ok) {
    throw new Error(`Replicate file upload failed with status ${response.status}: ${await response.text()}`);
  }
  return (await response.json()) as UploadedFileT;
}

/** Best effort: Replicate expires uploads after a day anyway, so a failed delete is not an error. */
async function deleteUploadedFile(token: string, file: UploadedFileT): Promise<void> {
  try {
    await fetch(file.urls.get, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    // The upload expires on its own.
  }
}

/**
 * Generate a design with gpt-image-2.5-flare on Replicate and return it as a
 * PNG data URL, on a transparent background when removeBackground is set.
 * With a reference photo the model edits that photo; the upload is deleted
 * once the prediction ends. Replicate answers with a delivery URL that
 * expires, so the image is downloaded and inlined to keep the caller's data
 * URL contract.
 */
export async function generateDesignOnReplicate(
  prompt: string,
  removeBackground: boolean,
  reference?: ReferenceImageT,
): Promise<string> {
  const token = getToken();
  const uploaded = reference ? await uploadReferenceImage(token, reference) : null;

  let outputUrl: string;
  try {
    outputUrl = await runModel(token, DESIGN_MODEL, {
      prompt,
      aspect_ratio: "1:1",
      quality: "low",
      output_format: "png",
      number_of_images: 1,
      ...(uploaded ? { input_images: [uploaded.urls.get] } : {}),
      ...(removeBackground ? { background: "transparent" } : {}),
    });
  } finally {
    if (uploaded) await deleteUploadedFile(token, uploaded);
  }

  const image = await fetch(outputUrl);
  if (!image.ok) {
    throw new Error(`Failed to download the Replicate image: status ${image.status}`);
  }
  const b64 = Buffer.from(await image.arrayBuffer()).toString("base64");
  return `data:image/png;base64,${b64}`;
}
