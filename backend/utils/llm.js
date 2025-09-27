// backend/utils/llm.js
const openai = require('./openaiClient');

const FALLBACK_MODELS = [
  'gpt-3.5-turbo',     // widely available
  'gpt-4o-mini',       // if available in your account
  'gpt-4'              // try last (may 404 if not allowed)
];

function pickModelsFromEnv() {
  const envModel = process.env.OPENAI_MODEL?.trim();
  if (!envModel) return FALLBACK_MODELS;
  // put envModel first, then others (avoid duplicates)
  return Array.from(new Set([envModel, ...FALLBACK_MODELS]));
}

async function tryCreateCompletion(model, messages) {
  // using the same style as earlier (chat.completions)
  try {
    const resp = await openai.chat.completions.create({
      model,
      messages,
      temperature: 0,
      max_tokens: 400
    });
    return { success: true, resp, model };
  } catch (err) {
    // bubble 404 or other errors up to the caller with model info
    return { success: false, err, model };
  }
}

async function extractEntitiesWithLLM(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('extractEntitiesWithLLM: rawText must be a non-empty string');
  }

  const system = `You are an assistant that extracts appointment fields from user text.
Return a JSON object ONLY (no extra text). The JSON must contain:
- date_phrase: (string|null)
- time_phrase: (string|null)
- department: (string|null)
- confidence: (number between 0.0 and 1.0)
If unsure, set fields to null and confidence < 0.7.`;

  const user = `Extract fields from the following text: "${rawText}"`;

  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user }
  ];

  const models = pickModelsFromEnv();
  let lastError = null;

  for (const model of models) {
    const tryRes = await tryCreateCompletion(model, messages);
    if (!tryRes.success) {
      // Log and continue to next model for fallback
      console.warn(`LLM try failed for model=${model}:`, tryRes.err?.message || tryRes.err);
      lastError = tryRes.err;
      // If it's a 404 for this model, try next; if it's other error maybe continue too
      continue;
    }

    const content = tryRes.resp?.choices?.[0]?.message?.content;
    if (!content) {
      lastError = new Error('No content returned from LLM');
      continue;
    }

    // try parse JSON
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      // try to extract JSON substring
      const m = content.match(/\{[\s\S]*\}/);
      if (m) {
        try { parsed = JSON.parse(m[0]); } catch (e2) { parsed = null; }
      } else parsed = null;
    }

    if (!parsed) {
      lastError = new Error(`Model ${tryRes.model} returned non-JSON content: ${content.slice(0,200)}`);
      continue; // try next model
    }

    // sanitize and return
    const entities = {
      date_phrase: parsed.date_phrase ?? null,
      time_phrase: parsed.time_phrase ?? null,
      department: parsed.department ?? null
    };
    const confidence = typeof parsed.confidence === 'number'
      ? Math.max(0, Math.min(1, parsed.confidence))
      : 0.0;

    return { entities, entities_confidence: confidence, raw_llm: content, used_model: tryRes.model };
  }

  // all models failed
  const errMsg = lastError?.message ? `LLM extraction failed: ${lastError.message}` : 'LLM extraction failed: unknown';
  throw new Error(errMsg);
}

module.exports = { extractEntitiesWithLLM };
