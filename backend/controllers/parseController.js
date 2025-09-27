// const path = require('path');
// const fs = require('fs');
// const tesseractUtil = require('../utils/ocr');
// const entityUtil = require('../utils/entities');
// const normalizeUtil = require('../utils/normalize');


// // main parse handler
// exports.handleParse = async (req, res) => {
//     try {
//         let raw_text = '';
//         let ocr_confidence = null;

//         if (req.file) {
//             // req.file may have .path (disk storage) or .buffer (memoryStorage)
//             if (req.file.path) {
//                 const ocr = await tesseractUtil.runOcr(req.file.path);
//                 raw_text = ocr.raw;
//                 ocr_confidence = ocr.confidence;
//             } else if (req.file.buffer) {
//                 // pass buffer to runOcr which writes a temp file then OCRs
//                 const ocr = await tesseractUtil.runOcr(req.file.buffer);
//                 raw_text = ocr.raw;
//                 ocr_confidence = ocr.confidence;
//             } else {
//                 return res.status(400).json({ error: 'Uploaded file missing path/buffer' });
//             }
//         } else if (req.body.text) {
//             raw_text = req.body.text;
//             ocr_confidence = 0.99; // typed text
//         } else {
//             return res.status(400).json({ error: 'Provide text or image' });
//         }


//         // entity extraction
//         const entitiesRes = entityUtil.extractEntities(raw_text);


//         // normalization
//         const normalizedRes = normalizeUtil.normalizeDatetime(entitiesRes.entities.date_phrase, entitiesRes.entities.time_phrase);


//         // compute status based on thresholds
//         const thresholds = { ocr: 0.7, entities: 0.7, normalization: 0.75 };
//         const status = (ocr_confidence >= thresholds.ocr && entitiesRes.entities_confidence >= thresholds.entities && normalizedRes.confidence >= thresholds.normalization)
//             ? 'ok' : 'needs_clarification';


//         const response = {
//             raw_text,
//             ocr_confidence,
//             entities: entitiesRes.entities,
//             entities_confidence: entitiesRes.entities_confidence,
//             normalized: normalizedRes.normalized,
//             normalization_confidence: normalizedRes.confidence,
//             status,
//             suggestions: normalizedRes.suggestions || []
//         };


//         return res.json(response);
//     } catch (err) {
//         console.error(err);
//         return res.status(500).json({ error: 'Parse failed', details: err.message });
//     }
// };
const path = require('path');
const fs = require('fs');

const tesseractUtil = require('../utils/ocr');
const entityUtil = require('../utils/entities');
const normalizeUtil = require('../utils/normalize');

let llmUtil = null;
try {
  llmUtil = require('../utils/llm');
} catch (e) {
  llmUtil = null;
}

exports.handleParse = async (req, res) => {
  try {
    let raw_text = '';
    let ocr_confidence = null;

    // 1) Read input (file or typed text)
    if (req.file) {
      // req.file may have .path (disk storage) or .buffer (memoryStorage)
      if (req.file.path) {
        const ocr = await tesseractUtil.runOcr(req.file.path);
        raw_text = ocr.raw;
        ocr_confidence = ocr.confidence;
      } else if (req.file.buffer) {
        // pass buffer to runOcr which writes a temp file then OCRs
        const ocr = await tesseractUtil.runOcr(req.file.buffer);
        raw_text = ocr.raw;
        ocr_confidence = ocr.confidence;
      } else {
        return res.status(400).json({ error: 'Uploaded file missing path/buffer' });
      }
    } else if (req.body.text) {
      raw_text = req.body.text;
      ocr_confidence = 0.99; // high confidence for typed text
    } else {
      return res.status(400).json({ error: 'Provide text or image' });
    }

    // trim and guard
    raw_text = (typeof raw_text === 'string') ? raw_text.trim() : '';

    // 2) Initial rule-based extraction
    const ruleRes = entityUtil.extractEntities(raw_text);
    let chosenEntities = ruleRes.entities;
    let entities_confidence = ruleRes.entities_confidence;

    // 3) Optionally use LLM (OpenAI) for extraction
    const USE_LLM = String(process.env.USE_LLM || '').toLowerCase() === 'true';
    let llm_used = false;
    let llm_raw = null;
    let llm_entities_confidence = null;

    // Call LLM if enabled or rule-based confidence is below threshold
    const ENTITY_CONF_THRESHOLD = 0.75;
    if ((USE_LLM || entities_confidence < ENTITY_CONF_THRESHOLD) && llmUtil && typeof llmUtil.extractEntitiesWithLLM === 'function') {
      try {
        const llmRes = await llmUtil.extractEntitiesWithLLM(raw_text);
        // llmRes: { entities: {date_phrase, time_phrase, department}, entities_confidence, raw_llm }
        llm_raw = llmRes.raw_llm ?? null;
        llm_entities_confidence = Number(llmRes.entities_confidence ?? 0);

        // If LLM confidence is higher than rule-based, prefer LLM
        if (llm_entities_confidence > entities_confidence) {
          chosenEntities = llmRes.entities;
          entities_confidence = llm_entities_confidence;
          llm_used = true;
        } else {
          // we can still keep rule-based but set llm_used=true to indicate LLM was called
          llm_used = true;
        }
      } catch (err) {
        // LLM failed — log and continue with rule-based
        console.warn('LLM extraction failed:', err.message || err);
      }
    }

    // 4) Normalization using chosen entity phrases
    const normalizedRes = normalizeUtil.normalizeDatetime(
      chosenEntities?.date_phrase ?? null,
      chosenEntities?.time_phrase ?? null
    );

    // 5) Compute overall status with thresholds (same thresholds as before)
    const thresholds = { ocr: 0.7, entities: 0.7, normalization: 0.75 };
    const status = ( (ocr_confidence ?? 0) >= thresholds.ocr
                    && (entities_confidence ?? 0) >= thresholds.entities
                    && (normalizedRes.confidence ?? 0) >= thresholds.normalization )
      ? 'ok' : 'needs_clarification';

    // 6) Build response (include LLM audit fields)
    const response = {
      raw_text,
      ocr_confidence,
      entities: chosenEntities,
      entities_confidence,
      // include both normalized output and the confidence
      normalized: normalizedRes.normalized,
      normalization_confidence: normalizedRes.confidence,
      status,
      suggestions: normalizedRes.suggestions || [],
      // LLM audit (useful for monitoring and debugging)
      llm_used,
      llm_raw,
      llm_entities_confidence
    };

    return res.json(response);
  } catch (err) {
    console.error('Parse failed:', err);
    return res.status(500).json({ error: 'Parse failed', details: err.message });
  }
};
