const Tesseract = require('tesseract.js');
const fs = require('fs');
const path = require('path');

async function runOcr(input) {
  // input can be:
  // - string file path (preferred)
  // - Buffer (we'll write to a temp file then use Tesseract)
  let tmpPath = null;
  let useTemp = false;
  try {
    if (!input) throw new Error('No OCR input provided');

    let workerInput = input;
    if (Buffer.isBuffer(input)) {
      // ensure uploads dir exists
      const uploadsDir = path.join(__dirname, '..', 'uploads');
      if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

      tmpPath = path.join(uploadsDir, `tmp-ocr-${Date.now()}.png`);
      fs.writeFileSync(tmpPath, input);
      workerInput = tmpPath;
      useTemp = true;
    }

    const res = await Tesseract.recognize(workerInput, 'eng', { logger: m => {} });

    const raw = (res && res.data && res.data.text) ? res.data.text.trim() : '';
    // words array may be undefined in some tesseract outputs; guard it
    const words = (res && res.data && Array.isArray(res.data.words)) ? res.data.words : [];

    let avgConf = 0.5; // default
    if (words.length) {
      const confidences = words.map(w => (typeof w.confidence === 'number' ? w.confidence : 0));
      const sum = confidences.reduce((a, b) => a + b, 0);
      avgConf = (sum / confidences.length) / 100; // convert 0-100 -> 0-1
    } else if (res && res.data && typeof res.data.confidence === 'number') {
      // some versions provide data.confidence (0..1)
      avgConf = Number(res.data.confidence);
    } else {
      // fallback heuristic: proportion of alpha tokens
      const tokens = raw.match(/\w+/g) || [];
      const alphaTokens = tokens.filter(t => /[A-Za-z]/.test(t));
      avgConf = tokens.length ? Math.min(0.99, Math.max(0.2, alphaTokens.length / tokens.length)) : 0.5;
    }

    return { raw, confidence: Number(avgConf.toFixed(2)), rawRes: res };
  } catch (err) {
    // rethrow with clearer message
    throw new Error('OCR failed: ' + err.message);
  } finally {
    // cleanup temp file if we created one
    try {
      if (useTemp && tmpPath && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch (e) {
      // ignore cleanup errors
      console.warn('Temp OCR cleanup failed:', e.message);
    }
  }
}

module.exports = { runOcr };
