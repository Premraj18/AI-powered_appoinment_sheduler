const chrono = require('chrono-node');
const Fuse = require('fuse.js');
const stringSimilarity = require('string-similarity');


const DEPARTMENTS = [
    { name: 'Dentistry' },
    { name: 'Cardiology' },
    { name: 'Dermatology' },
    { name: 'Ophthalmology' },
    { name: 'General Physician' },
    { name: 'Orthopedics' }
];
const fuse = new Fuse(DEPARTMENTS, { keys: ['name'], threshold: 0.4 });

function fuzzyDepartmentMatch(text) {
    const f = fuse.search(text);
    if (f && f.length > 0) {
        return { department: f[0].item.name, score: 1 - f[0].score };
    }
    const ss = stringSimilarity.findBestMatch(text, DEPARTMENTS.map(d => d.name));
    return { department: ss.bestMatch.target, score: ss.bestMatch.rating };
}

function extractEntities(text) {
    const lowered = text.toLowerCase();


    // chrono parse for a wide date/time expression
    const chronoResults = chrono.parse(text, new Date(), { forwardDate: true });
    let date_phrase = null, time_phrase = null;
    if (chronoResults.length > 0) {
        const r = chronoResults[0];
        date_phrase = r.text;
        // if chrono captured hour
        const known = r.start && r.start.knownValues ? r.start.knownValues : {};
        if (known.hour !== undefined) {
            const h = known.hour; const m = known.minute || 0;
            const hour12 = (h % 12) || 12;
            const ampm = h >= 12 ? 'pm' : 'am';
            time_phrase = `${hour12}:${String(m).padStart(2, '0')} ${ampm}`;
        } else {
            // fallback search for explicit time tokens
            const timeRe = /(\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\@\s*\d{1,2}(:\d{2})?)/i;
            const tmatch = text.match(timeRe);
            time_phrase = tmatch ? tmatch[0] : null;
        }
    } else {
        const timeRe = /(\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\@\s*\d{1,2}(:\d{2})?)/i;
        const tmatch = text.match(timeRe);
        time_phrase = tmatch ? tmatch[0] : null;


        const dateRe = /\b(today|tomorrow|next\s+\w+|this\s+\w+|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;
        const dmatch = text.match(dateRe);
        date_phrase = dmatch ? dmatch[0] : null;
    }


    // department detection
    const deptMatch = fuzzyDepartmentMatch(text);


    // entities confidence heuristic
    let entScores = [];
    if (date_phrase) entScores.push(0.9);
    if (time_phrase) entScores.push(0.9);
    if (deptMatch && deptMatch.score !== undefined) entScores.push(Number(deptMatch.score));
    const entities_confidence = entScores.length ? Number((entScores.reduce((a, b) => a + b, 0) / entScores.length).toFixed(2)) : 0.0;


    return {
        entities: {
            date_phrase,
            time_phrase,
            department: deptMatch.department
        },
        entities_confidence
    };
}

module.exports = { extractEntities };