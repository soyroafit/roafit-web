/* ROAFIT · Estimación orientativa para adultos. Sin dependencias externas. */
(function () {
    'use strict';
    const form = document.getElementById('calorieForm');
    const results = document.getElementById('results');
    const status = document.getElementById('formStatus');
    const notice = document.getElementById('savedNotice');
    const eligibility = document.getElementById('calorieEligibility');
    const fields = ['edad', 'peso', 'altura', 'actividad', 'objetivo'];
    const activities = [1.2, 1.375, 1.55, 1.725, 1.9];
    const goals = { grasa: 'Bajar grasa corporal', musculo: 'Aumentar masa muscular', mantener: 'Mantener el peso actual' };
    let currentData = null;

    fields.forEach(function (id) {
        const error = document.createElement('p');
        error.id = id + 'Error';
        error.className = 'calc-error';
        document.getElementById(id).after(error);
        const input = document.getElementById(id);
        input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '') + ' ' + error.id).trim());
    });
    eligibility.setAttribute('aria-describedby', 'calorieEligibilityError');

    function setError(id, message) {
        document.getElementById(id + 'Error').textContent = message;
        document.getElementById(id).setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    function readValues() {
        return {
            sexo: document.querySelector('input[name="sexo"]:checked').value,
            edad: Number(document.getElementById('edad').value),
            peso: Number(document.getElementById('peso').value),
            altura: Number(document.getElementById('altura').value),
            actividad: Number(document.getElementById('actividad').value),
            objetivo: document.getElementById('objetivo').value
        };
    }
    function validate(data, showErrors) {
        const errors = {};
        if (!Number.isInteger(data.edad) || data.edad < 18 || data.edad > 100) errors.edad = 'Introduce una edad entera entre 18 y 100 años.';
        if (!Number.isFinite(data.peso) || data.peso < 30 || data.peso > 300 || !document.getElementById('peso').validity.valid) errors.peso = 'Introduce un peso entre 30 y 300 kg, con un decimal como máximo.';
        if (!Number.isInteger(data.altura) || data.altura < 120 || data.altura > 250) errors.altura = 'Introduce una altura entera entre 120 y 250 cm.';
        if (!activities.includes(data.actividad)) errors.actividad = 'Selecciona tu actividad diaria.';
        if (!Object.hasOwn(goals, data.objetivo)) errors.objetivo = 'Selecciona tu objetivo.';
        if (showErrors) fields.forEach(id => setError(id, errors[id] || ''));
        return Object.keys(errors);
    }
    function estimate(data) {
        const tmb = 10 * data.peso + 6.25 * data.altura - 5 * data.edad + (data.sexo === 'hombre' ? 5 : -161);
        const tdee = tmb * data.actividad;
        const factor = data.objetivo === 'grasa' ? .9 : data.objetivo === 'musculo' ? 1.05 : 1;
        const recommended = Math.round(tdee * factor / 10) * 10;
        const bmi = data.peso / Math.pow(data.altura / 100, 2);
        // Son límites conservadores de la herramienta, no umbrales de seguridad clínica.
        const needsReview = tmb <= 0 || recommended < 1200 || (data.objetivo === 'grasa' && (recommended < tmb || bmi < 18.5));
        return Object.assign({}, data, {
            version: 2, tmb: Math.round(tmb), tdee: Math.round(tdee),
            recomendada: needsReview ? null : recommended,
            ajuste: Math.round((factor - 1) * 100), requiereValoracion: needsReview,
            proteina: bmi >= 18.5 && bmi < 30 ? { min: Math.round(data.peso * 1.4), max: Math.round(data.peso * 2) } : null,
            calorias: { mantenimiento: Math.round(tdee), recomendada: needsReview ? null : recommended },
            fecha: new Date().toLocaleString('es-ES')
        });
    }
    function render(data) {
        document.getElementById('goalLabel').textContent = goals[data.objetivo];
        document.getElementById('recommendedCalories').textContent = data.recomendada.toLocaleString('es-ES');
        document.getElementById('resultExplanation').textContent = data.ajuste === 0
            ? 'Estimación de mantenimiento: el punto de partida es tu gasto diario calculado.'
            : 'Ajuste inicial del ' + (data.ajuste > 0 ? '+' : '−') + Math.abs(data.ajuste) + ' % sobre tu gasto diario estimado.';
        const body = document.getElementById('resultsBody');
        body.replaceChildren();
        [['Gasto en reposo estimado (TMB)', data.tmb], ['Gasto diario total estimado', data.tdee]].forEach(function (item) {
            const row = body.insertRow();
            const label = document.createElement('th');
            label.scope = 'row'; label.textContent = item[0]; row.appendChild(label);
            row.insertCell().textContent = item[1].toLocaleString('es-ES');
        });
        document.getElementById('proteinText').textContent = data.proteina
            ? 'Para adultos sanos que entrenan, una referencia general de 1,4–2,0 g/kg/día equivale, con tu peso, a unos ' + data.proteina.min + '–' + data.proteina.max + ' g/día. No necesitas alcanzar el extremo superior; la cantidad se adapta a tu contexto.'
            : 'No aplicamos automáticamente un rango de proteína a tu peso. Un profesional puede ajustar la referencia según tu composición corporal, actividad y salud.';
        results.classList.add('show');
    }
    function updateCoach() {
        const button = document.getElementById('sendToCoachBtn');
        if (button) {
            button.disabled = !currentData;
            button.title = currentData ? '' : 'Calcula un resultado actualizado para enviarlo.';
        }
    }
    function invalidate() {
        currentData = null;
        results.classList.remove('show');
        status.textContent = 'Pulsa «Calcular mi orientación» para actualizar el resultado.';
        notice.textContent = '';
        updateCoach();
    }
    form.addEventListener('input', invalidate);
    form.addEventListener('change', invalidate);
    form.addEventListener('submit', function (event) {
        event.preventDefault();
        currentData = null;
        results.classList.remove('show');
        updateCoach();
        const data = readValues();
        const errors = validate(data, true);
        setError('calorieEligibility', eligibility.checked ? '' : 'Confirma que esta orientación es adecuada para tu situación. Si no lo es, consulta con un profesional sanitario.');
        if (!eligibility.checked) errors.push('calorieEligibility');
        if (errors.length) {
            status.textContent = 'Revisa los campos indicados antes de calcular.';
            document.getElementById(errors[0]).focus();
            return;
        }
        const calculated = estimate(data);
        if (calculated.requiereValoracion) {
            status.textContent = 'Con estos datos, esta herramienta no propone un objetivo automático. Comprueba los valores; si son correctos, consulta con un profesional sanitario para individualizar la alimentación.';
            return;
        }
        currentData = calculated;
        render(currentData);
        try {
            localStorage.setItem('calorieData', JSON.stringify(currentData));
            status.textContent = 'Resultado guardado en este navegador. Solo se comparte si eliges enviarlo al coach.';
        } catch (error) {
            status.textContent = 'Resultado calculado. El navegador no permite guardarlo: al cerrar esta página no se conservará.';
        }
        notice.textContent = '';
        updateCoach();
        results.focus({ preventScroll: true });
        results.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    // Los resultados actuales se comparten desde memoria incluso si falla localStorage.
    window.RoafitCalorieCalculator = { getCurrentData: function () { return currentData; } };
    try {
        const saved = JSON.parse(localStorage.getItem('calorieData') || 'null');
        if (saved && typeof saved === 'object') {
            if (saved.sexo === 'hombre' || saved.sexo === 'mujer') document.getElementById(saved.sexo).checked = true;
            fields.forEach(function (id) {
                if (typeof saved[id] === 'number' || typeof saved[id] === 'string') document.getElementById(id).value = String(saved[id]);
            });
            if (!validate(readValues(), false).length) {
                const restored = estimate(readValues());
                if (saved.version === 2 && !restored.requiereValoracion) render(restored);
                notice.textContent = saved.version === 2
                    ? 'Datos recuperados del último cálculo. Confirma la casilla y vuelve a calcular antes de usar o enviar el resultado.'
                    : 'Hemos recuperado tus datos de la versión anterior. Confirma la casilla y calcula para obtener la nueva orientación.';
            } else notice.textContent = 'Hemos recuperado tus datos. Revisa los campos antes de calcular.';
        }
    } catch (error) {
        notice.textContent = 'No se pudieron recuperar los datos guardados. Puedes completar un cálculo nuevo.';
    }
    if (typeof RoafitCoachSender !== 'undefined') RoafitCoachSender.init('coachButtonContainer');
    updateCoach();
})();
