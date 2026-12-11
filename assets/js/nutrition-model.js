/* Datos y compatibilidad del tracker nutricional. Fechas locales sin conversión UTC. */
(function (root) {
    'use strict';
    const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    function date(value) {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Fecha no válida.');
        const d = new Date(value + 'T12:00:00');
        if (Number.isNaN(d.getTime()) || iso(d) !== value) throw new Error('Fecha no válida.');
        return d;
    }
    function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function addDays(value, days) { const d = date(value); d.setDate(d.getDate() + days); return iso(d); }
    function monday(value) { const d = date(value); return addDays(value, -((d.getDay() + 6) % 7)); }
    function today() { return iso(new Date()); }
    function marks(value) {
        if (!Array.isArray(value) || value.length !== 7 || value.some(x => typeof x !== 'boolean')) throw new Error('Las marcas de cada objetivo deben contener siete días válidos.');
        return value.slice();
    }
    function goal(value, legacy) {
        if (!record(value) || typeof value.text !== 'string') throw new Error('Objetivo no válido.');
        const days = marks(value.days);
        const minimumDays = legacy ? Array(7).fill(false) : marks(value.minimumDays);
        if (days.some((x, i) => x && minimumDays[i])) throw new Error('Un día no puede tener dos versiones marcadas.');
        const target = legacy ? 7 : value.target;
        if (!Number.isInteger(target) || target < 1 || target > 7) throw new Error('Frecuencia no válida.');
        if (!legacy && typeof value.minimum !== 'string') throw new Error('Versión mínima no válida.');
        return { text: value.text, minimum: legacy ? '' : value.minimum, target, days, minimumDays };
    }
    function normalize(value) {
        if (!record(value)) throw new Error('El archivo no contiene un tracker nutricional válido.');
        if (value.version === 2) {
            if (!Array.isArray(value.weeks) || !value.weeks.length || value.weeks.length > 1000) throw new Error('Lista de semanas no válida.');
            const ids = new Set(), dates = new Set();
            const weeks = value.weeks.map(w => {
                if (!record(w) || typeof w.id !== 'string' || !/^[\w-]{1,100}$/.test(w.id) || ids.has(w.id)) throw new Error('Identificador de semana no válido o repetido.');
                ids.add(w.id);
                if (w.start !== null) {
                    date(w.start);
                    if (monday(w.start) !== w.start || dates.has(w.start)) throw new Error('Las semanas deben comenzar un lunes y no repetir fechas.');
                    dates.add(w.start);
                }
                if (!Array.isArray(w.objectives) || w.objectives.length > 100 || typeof w.notes !== 'string' || typeof w.label !== 'string') throw new Error('Contenido de semana no válido.');
                return { id: w.id, start: w.start, label: w.label, objectives: w.objectives.map(o => goal(o, false)), notes: w.notes };
            });
            return { version: 2, currentWeek: ids.has(value.currentWeek) ? value.currentWeek : weeks[0].id, weeks };
        }
        const keys = Object.keys(value);
        if (!keys.length || keys.length > 1000 || keys.some(k => !/^[1-9]\d{0,5}$/.test(k))) throw new Error('El formato no corresponde a una exportación nutricional compatible.');
        const weeks = keys.sort((a, b) => Number(a) - Number(b)).map(k => {
            const w = value[k];
            if (!record(w) || !Array.isArray(w.objectives) || w.objectives.length > 100 || typeof w.notes !== 'string') throw new Error('Registro anterior no válido.');
            return { id: 'legacy-' + k, start: null, label: 'Semana ' + k + (k === '5' ? '+' : '') + ' anterior', objectives: w.objectives.map(o => goal(o, true)), notes: w.notes };
        });
        return { version: 2, currentWeek: weeks[weeks.length - 1].id, weeks };
    }
    function blankGoal(text = '', minimum = '', target = 7) { return { text, minimum, target, days: Array(7).fill(false), minimumDays: Array(7).fill(false) }; }
    function newWeek(start, source) {
        if (monday(start) !== start) throw new Error('Elige el lunes de inicio.');
        return { id: 'week-' + start, start, label: '', notes: '', objectives: source ? source.objectives.map(o => blankGoal(o.text, o.minimum, o.target)) : [] };
    }
    function newState() { const w = newWeek(monday(today())); return { version: 2, currentWeek: w.id, weeks: [w] }; }
    function progress(o) {
        const full = o.days.filter(Boolean).length, minimal = o.minimumDays.filter(Boolean).length;
        return { full, minimal, done: full + minimal, percent: Math.min(100, Math.round((full + minimal) / o.target * 100)) };
    }
    function range(w) {
        if (/^program-[1-5]$/.test(w.id)) return w.label;
        if (!w.start) return w.label + ' · sin fecha';
        const format = d => date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
        return format(w.start) + ' – ' + format(addDays(w.start, 6));
    }
    function newProgram() {
        return { version: 2, currentWeek: 'program-1', weeks: Array.from({ length: 5 }, (_, i) => ({ id: 'program-' + (i + 1), start: null, label: 'Semana ' + (i + 1) + (i === 4 ? '+' : ''), objectives: [], notes: '' })) };
    }
    function isProgram(value) {
        return value && value.version === 2 && Array.isArray(value.weeks) && [1, 2, 3, 4, 5].every(n => value.weeks.some(w => w.id === 'program-' + n));
    }
    function program(value) {
        const previous = normalize(value);
        if (isProgram(previous)) {
            if (!/^program-[1-5]$/.test(previous.currentWeek)) previous.currentWeek = 'program-1';
            return previous;
        }
        const result = newProgram(), used = new Set(), mapping = new Map(), remaining = [];
        function put(w, n) {
            const target = result.weeks[n - 1]; target.objectives = w.objectives; target.notes = w.notes;
            used.add(n); mapping.set(w.id, target.id);
        }
        // Los registros originales mantienen exactamente su número de semana.
        previous.weeks.forEach(w => {
            const match = /^legacy-([1-5])$/.exec(w.id);
            if (match) put(w, Number(match[1])); else remaining.push(w);
        });
        // La vista previa con fechas se incorpora sin exigir que el usuario las gestione.
        remaining.sort((a, b) => (a.start || '').localeCompare(b.start || '')).forEach(w => {
            const available = [1, 2, 3, 4, 5].find(n => !used.has(n));
            if (available) put(w, available);
            else result.weeks.push(Object.assign({}, w, { id: 'archive-' + result.weeks.length }));
        });
        result.currentWeek = mapping.get(previous.currentWeek) || 'program-1';
        return result;
    }
    const api = { normalize, blankGoal, newWeek, newState, newProgram, isProgram, program, progress, range, date, iso, addDays, monday, today };
    root.RoafitNutritionModel = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
