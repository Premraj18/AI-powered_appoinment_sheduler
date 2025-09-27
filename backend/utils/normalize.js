const chrono = require('chrono-node');
const { DateTime } = require('luxon');


function normalizeDatetime(date_phrase, time_phrase) {
    const result = { normalized: null, confidence: 0.0, suggestions: [] };
    if (!date_phrase && !time_phrase) {
        result.suggestions.push('Please provide a date or time phrase.');
        return result;
    }


    const toParse = [date_phrase, time_phrase].filter(Boolean).join(' ');
    // try chrono parse with forwardDate
    const chronoDate = chrono.parseDate(toParse, new Date(), { forwardDate: true });
    if (chronoDate) {
        const dt = DateTime.fromJSDate(chronoDate).setZone('Asia/Kolkata');
        result.normalized = {
            date: dt.toISODate(),
            time: dt.toFormat('HH:mm'),
            tz: 'Asia/Kolkata',
            datetime_iso: dt.toISO()
        };
        result.confidence = 0.9;
        return result;
    }
    // fallback attempts
    if (date_phrase) {
        const d = chrono.parseDate(date_phrase, new Date(), { forwardDate: true });
        if (d) {
            const dt = DateTime.fromJSDate(d).setZone('Asia/Kolkata');
            result.normalized = { date: dt.toISODate(), time: null, tz: 'Asia/Kolkata', datetime_iso: null };
            result.confidence = 0.6;
            result.suggestions.push('Time missing; please confirm a time (e.g., 15:00 or 3pm).');
            return result;
        }
    }


    result.suggestions.push('Could not normalize date/time reliably. Provide a clearer phrase like "next Friday at 3pm" or an ISO date/time.');
    return result;
}


module.exports = { normalizeDatetime };