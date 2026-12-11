(function () {
    'use strict';
    const M = window.RoafitNutritionModel;
    const KEY = 'nutritionTracker', LEGACY = 'nutritionTracker_v1_backup', BEFORE = 'nutritionTracker_before_replace', SIMPLE = 'nutritionTracker_before_simple_program';
    const $ = id => document.getElementById(id);
    const esc = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const templates = {
        vegetables: ['Añadir verdura a dos comidas', 'Añadir verdura a una comida', 5],
        fruit: ['Incluir fruta en mi día', 'Elegir una fruta que me guste', 5],
        protein: ['Incluir un alimento proteico en mis comidas principales', 'Incluirlo en una comida', 5],
        water: ['Tener agua disponible y beber durante el día', 'Llenar un vaso o mi botella', 7],
        cooking: ['Preparar una comida en casa', 'Preparar un ingrediente para otra comida', 3],
        legumes: ['Incluir legumbres en una comida', 'Añadir unas cucharadas a otro plato', 3],
        custom: ['', '', 3]
    };
    let state, originalRaw = null, locked = false, unsaved = false, saveTimer;
    const current = () => state.weeks.find(w => w.id === state.currentWeek);
    function message(text) { $('storageStatus').textContent = text; }
    function save() {
        unsaved = true;
        if (locked) { message('El registro anterior no se ha sobrescrito. Descarga su respaldo y restaura un archivo válido antes de guardar.'); updateCoach(); return false; }
        try {
            localStorage.setItem(KEY, JSON.stringify(state)); unsaved = false;
            message('');
            $('saveIndicator').classList.add('show'); clearTimeout(saveTimer);
            saveTimer = setTimeout(() => $('saveIndicator').classList.remove('show'), 1500);
            updateCoach(); return true;
        } catch (error) {
            message('No se pudo guardar en el navegador. Tus cambios siguen abiertos: exporta una copia antes de cerrar.');
            updateCoach(); return false;
        }
    }
    function updateCoach() {
        const button = $('sendToCoachBtn');
        if (button) { button.disabled = locked || !current().objectives.some(o => o.text.trim()); button.title = button.disabled ? 'Añade un objetivo a la semana visible para compartirlo.' : 'Enviar la semana visible'; }
    }
    function load() {
        try {
            originalRaw = localStorage.getItem(KEY);
            if (!originalRaw) { state = M.newProgram(); return; }
            const parsed = JSON.parse(originalRaw);
            state = M.program(parsed);
            if (!M.isProgram(parsed)) {
                // Copia literal antes de adaptar versiones anteriores al programa de cinco semanas.
                localStorage.setItem(SIMPLE, originalRaw);
                if (parsed.version !== 2 && !localStorage.getItem(LEGACY)) localStorage.setItem(LEGACY, originalRaw);
                $('exportOriginal').hidden = false;
                const saved = save();
                if (saved) message('Tus objetivos, marcas y notas anteriores se han conservado. También tienes una copia anterior descargable.');
            } else if (localStorage.getItem(BEFORE) || localStorage.getItem(SIMPLE) || localStorage.getItem(LEGACY)) $('exportOriginal').hidden = false;
        } catch (error) {
            if (!state) state = M.newProgram();
            locked = true;
            $('exportOriginal').hidden = !originalRaw;
            message('No se pudo leer o respaldar el registro anterior. Se conserva sin sobrescribir: descarga el respaldo anterior antes de continuar.');
        }
    }
    function renderWeeks() {
        $('programWeeks').innerHTML = [1, 2, 3, 4, 5].map(n => {
            const id = 'program-' + n, active = state.currentWeek === id;
            return '<button type="button" class="week-btn ' + (active ? 'active' : '') + '" data-week="' + id + '" aria-pressed="' + active + '">Semana ' + n + (n === 5 ? '+' : '') + '</button>';
        }).join('');
    }
    function renderGoals(focusId) {
        const w = current();
        $('goalLimit').textContent = w.objectives.length > 3 ? 'Conservas tus ' + w.objectives.length + ' objetivos anteriores.' : 'Elige hasta tres objetivos. Puedes editar los ejemplos a tu manera.';
        $('addGoal').disabled = w.objectives.length >= 3;
        $('addCustomGoal').disabled = w.objectives.length >= 3;
        $('objectivesContent').innerHTML = w.objectives.length ? w.objectives.map((o, i) => {
            const p = M.progress(o);
            let html = '<article class="objective-card" aria-labelledby="goalLabel' + i + '"><div class="objective-header"><span class="objective-number" aria-hidden="true">' + (i + 1) + '</span><label class="nutrition-sr-only" id="goalLabel' + i + '" for="goalText' + i + '">Mi objetivo ' + (i + 1) + '</label><input id="goalText' + i + '" class="objective-input" data-field="text" data-index="' + i + '" value="' + esc(o.text) + '" placeholder="Escribe tu objetivo"></div>';
            html += '<div class="nutrition-frequency"><label for="goalTarget' + i + '">¿Cuántos días esta semana?</label><select id="goalTarget' + i + '" data-field="target" data-index="' + i + '">' + Array.from({ length: 7 }, (_, j) => '<option value="' + (j + 1) + '"' + (o.target === j + 1 ? ' selected' : '') + '>' + (j + 1) + (j === 0 ? ' día' : ' días') + '</option>').join('') + '</select></div>';
            html += '<div class="days-grid" role="group" aria-label="Días del objetivo ' + (i + 1) + '">';
            ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].forEach((day, d) => {
                const checked = o.days[d] || o.minimumDays[d];
                html += '<button type="button" id="day-' + i + '-' + d + '" class="day-box ' + (checked ? 'checked' : '') + '" data-day="' + d + '" data-index="' + i + '" aria-label="' + day + ', objetivo ' + (i + 1) + ': ' + (checked ? 'realizado' : 'sin marcar') + '" aria-pressed="' + checked + '"><span class="day-name">' + day + '</span><span class="checkbox" aria-hidden="true">' + (checked ? '✓' : '') + '</span></button>';
            });
            html += '</div><div class="progress-section"><progress value="' + Math.min(p.done, o.target) + '" max="' + o.target + '" aria-label="Constancia del objetivo ' + (i + 1) + '"></progress><p class="progress-text">' + p.done + ' de ' + o.target + ' días registrados · ' + p.percent + ' %</p></div>';
            return html + '<button type="button" class="nutrition-remove" data-remove="' + i + '">Retirar objetivo ' + (i + 1) + '</button></article>';
        }).join('') : '<p class="nutrition-muted">Añade un objetivo básico o escribe uno propio para empezar.</p>';
        $('weekNotes').value = w.notes;
        updateCoach(); if (focusId && $(focusId)) $(focusId).focus({ preventScroll: true });
    }
    function render() { renderWeeks(); renderGoals(); }
    function download(raw, name) {
        const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    function backupBeforeReplace() {
        // Si hay cambios no guardados, respaldar la memoria además del original recuperable.
        const raw = locked && originalRaw ? originalRaw : JSON.stringify(state);
        try { localStorage.setItem(BEFORE, raw); $('exportOriginal').hidden = false; return true; }
        catch (error) { message('No se pudo crear el respaldo. Exporta tus datos y libera espacio antes de restaurar o reiniciar. No se ha reemplazado nada.'); return false; }
    }
    function toggle(i, d) {
        const o = current().objectives[i];
        if (!o.text.trim()) { message('Escribe tu objetivo antes de marcar días.'); $('goalText' + i).focus(); return; }
        const checked = o.days[d] || o.minimumDays[d];
        o.days[d] = !checked; o.minimumDays[d] = false;
        save(); renderGoals('day-' + i + '-' + d);
    }
    load();
    $('programWeeks').addEventListener('click', e => {
        const button = e.target.closest('button[data-week]'); if (!button) return;
        state.currentWeek = button.dataset.week; save(); render();
        const selected = $('programWeeks').querySelector('[data-week="' + state.currentWeek + '"]');
        if (selected) selected.focus({ preventScroll: true });
    });
    function addGoal(template) {
        if (current().objectives.length >= 3) return;
        const [text, minimum, target] = templates[template];
        current().objectives.push(M.blankGoal(text, minimum, target));
        save(); renderGoals('goalText' + (current().objectives.length - 1));
    }
    $('addCustomGoal').addEventListener('click', () => addGoal('custom'));
    $('addGoalForm').addEventListener('submit', e => {
        e.preventDefault(); addGoal($('goalTemplate').value);
    });
    $('objectivesContent').addEventListener('input', e => {
        const field = e.target.dataset.field;
        if (field === 'text' || field === 'minimum') { current().objectives[Number(e.target.dataset.index)][field] = e.target.value; save(); }
    });
    $('objectivesContent').addEventListener('change', e => {
        if (e.target.dataset.field === 'target') { current().objectives[Number(e.target.dataset.index)].target = Number(e.target.value); save(); renderGoals(e.target.id); }
    });
    $('objectivesContent').addEventListener('click', e => {
        const button = e.target.closest('button'); if (!button) return;
        if (button.dataset.day !== undefined) toggle(Number(button.dataset.index), Number(button.dataset.day));
        if (button.dataset.remove !== undefined && confirm('¿Retirar este objetivo y sus marcas de esta semana? Se conservará un respaldo del registro previo.')) {
            if (!backupBeforeReplace()) return;
            current().objectives.splice(Number(button.dataset.remove), 1); save(); renderGoals();
        }
    });
    $('weekNotes').addEventListener('input', e => { current().notes = e.target.value; save(); });
    $('printNutrition').addEventListener('click', () => window.print());
    $('exportNutrition').addEventListener('click', () => download(JSON.stringify(state, null, 2), 'nutrition-tracker-' + M.today() + '.json'));
    $('exportOriginal').addEventListener('click', () => {
        try { const raw = localStorage.getItem(BEFORE) || localStorage.getItem(SIMPLE) || localStorage.getItem(LEGACY) || originalRaw; if (raw) download(raw, 'nutrition-tracker-respaldo-anterior.json'); }
        catch (e) { if (originalRaw) download(originalRaw, 'nutrition-tracker-respaldo-anterior.json'); else message('No se pudo recuperar el respaldo.'); }
    });
    $('importNutrition').addEventListener('click', () => $('nutritionFile').click());
    $('nutritionFile').addEventListener('change', async e => {
        const file = e.target.files[0]; if (!file) return;
        try {
            if (file.size > 2 * 1024 * 1024) throw new Error('El archivo supera el límite de 2 MB.');
            const restored = M.program(JSON.parse(await file.text()));
            if (!confirm('¿Restaurar ' + restored.weeks.length + ' semana(s)? Reemplazará el registro abierto. Antes conservaremos un respaldo descargable.')) return;
            if (!backupBeforeReplace()) return;
            // Escribir antes de cambiar la memoria: si falla, conservar el registro abierto.
            localStorage.setItem(KEY, JSON.stringify(restored));
            state = restored; locked = false; unsaved = false; render();
            message('Archivo restaurado y guardado. Puedes descargar el respaldo del registro anterior.');
        } catch (err) { message('No se ha restaurado el archivo ni reemplazado tu registro: ' + err.message); }
        finally { e.target.value = ''; }
    });
    $('resetNutrition').addEventListener('click', () => {
        if (!confirm('¿Reiniciar el tracker? Reemplazará las semanas abiertas por una vacía. Se conservará un respaldo descargable.')) return;
        if (!backupBeforeReplace()) return;
        const fresh = M.newProgram();
        try { localStorage.setItem(KEY, JSON.stringify(fresh)); state = fresh; locked = false; unsaved = false; render(); message('Tracker reiniciado. El registro anterior sigue disponible como respaldo.'); }
        catch (e) { message('No se pudo reiniciar. Tus registros abiertos se conservan.'); }
    });
    window.addEventListener('beforeunload', e => { if (unsaved) { e.preventDefault(); e.returnValue = ''; } });
    window.RoafitNutritionTracker = { getCurrentData: () => locked ? null : state };
    if (window.RoafitCoachSender) window.RoafitCoachSender.init('coachButtonContainer');
    render();
})();
