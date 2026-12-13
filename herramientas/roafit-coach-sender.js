// roafit-coach-sender.js
// Envia los datos de los trackers a ROA FIT mediante los formularios de Brevo.

(function() {
    'use strict';

    const BREVO_FORMS = {
        base: 'https://02c40dc8.sibforms.com/serve/MUIFACSO3k0fwi1LfUxoZ8dvvKRHmL9jfAx31KGnSd__Gf9dfq88lDk1v1v39nZKOO37hEK4zTa9UueMV1MuPMHg9DB6-PZsF8vhPFBMEUubDr7_rFeSaQedQC5oNMSxjtSNhFr7LWZLBHfP37rSDdH3ss4ke0Gim_mYixMzVvDjvmP6AF2pRg4dtSAI5rstERi-2vS2Zyls3sol9w==',
        comunidad: 'https://02c40dc8.sibforms.com/serve/MUIFAO-QiVWySchTQA0J9mIxdlFt-HhDDsuoM91AfzEeN5sGSwToUKg8WfR0AL1EhsWsF6H12pHxH6xbIdyvhvTVw_-v2Ic5IaUTIC2PDgLuyPbSjZNtcyRLtf8YgcBb_Gq4v8L1N1wr2TlnxJbH6eAeKS08RjQlC4SSyxJgUbOmv2gTSFmc8fr8oDCoZQV-HOUcw2otWZTD7EZh7w=='
    };
    const ORIGEN_POR_TIPO = { habitos: 'Tracker hábitos', entrenamiento: 'Tracker entrenamiento', nutricion: 'Tracker nutricional', calorias: 'Calculadora calorías', general: 'Herramienta web' };
    let sending = false;

    // Crear el botón "Enviar a mi coach"
    function createCoachButton() {
        const button = document.createElement('button');
        button.id = 'sendToCoachBtn';
        button.innerHTML = 'Enviar a mi Coach';
        button.style.cssText = `
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            border: none;
            padding: 15px 30px;
            font-size: 1.1em;
            font-weight: bold;
            border-radius: 10px;
            cursor: pointer;
            margin: 20px 0;
            transition: transform 0.3s, box-shadow 0.3s;
            width: 100%;
            max-width: 400px;
        `;
        
        button.addEventListener('mouseover', () => {
            button.style.transform = 'translateY(-2px)';
            button.style.boxShadow = '0 10px 25px rgba(16, 185, 129, 0.3)';
        });
        
        button.addEventListener('mouseout', () => {
            button.style.transform = 'translateY(0)';
            button.style.boxShadow = 'none';
        });
        
        button.addEventListener('click', openCoachModal);
        
        return button;
    }

    // Crear el modal de contacto
    function createCoachModal() {
        const modalHTML = `
            <div id="coachModal" style="display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.7); overflow: auto;">
                <div style="background: white; margin: 50px auto; padding: 40px; border-radius: 20px; max-width: 500px; position: relative; animation: slideIn 0.3s;">
                    <span id="closeModal" style="position: absolute; top: 15px; right: 20px; font-size: 28px; font-weight: bold; cursor: pointer; color: #666;">&times;</span>
                    
                    <h2 style="color: #1a1a1a; margin-bottom: 10px;">Enviar a mi Coach</h2>
                    <p style="color: #666; margin-bottom: 30px;">¿Te gustaría recibir seguimiento personalizado? Completa estos datos y te contactaré para ayudarte.</p>
                    
                    <form id="coachContactForm">
                        <div style="margin-bottom: 20px;">
                            <label style="display: block; margin-bottom: 8px; color: #333; font-weight: 500;">
                                Nombre completo <span style="color: #e74c3c;">*</span>
                            </label>
                            <input type="text" id="coachNombre" maxlength="80" required style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px;">
                        </div>
                        
                        <div style="margin-bottom: 20px;">
                            <label style="display: block; margin-bottom: 8px; color: #333; font-weight: 500;">
                                Email <span style="color: #e74c3c;">*</span>
                            </label>
                            <input type="email" id="coachEmail" maxlength="254" required style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px;">
                        </div>
                        
                        <div style="margin-bottom: 20px;">
                            <label style="display: block; margin-bottom: 8px; color: #333; font-weight: 500;">
                                WhatsApp
                            </label>
                            <input type="tel" id="coachWhatsapp" maxlength="30" placeholder="+34 600 000 000" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px;">
                            <small style="color: #666; font-size: 0.9em;">Con código de país (opcional)</small>
                        </div>
                        
                        <div style="margin-bottom: 25px;">
                            <label style="display: block; margin-bottom: 8px; color: #333; font-weight: 500;">
                                ¿Qué te gustaría lograr?
                            </label>
                            <textarea id="coachObjetivo" maxlength="450" rows="3" placeholder="Ejemplo: Perder grasa, ganar músculo, crear hábito de entrenar..." style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px; resize: vertical;"></textarea>
                        </div>
                        
                        <div style="margin-bottom: 12px; font-size: 0.9em; color: #333; text-align:left;">
                            <label style="display:flex; gap:8px; align-items:flex-start; cursor:pointer;"><input type="checkbox" id="coachConsent" required style="margin-top:3px;"><span>Acepto la <a href="../privacidad.html" target="_blank" rel="noopener" style="color:#b38f00;">política de privacidad</a> y doy mi consentimiento explícito para que ROA FIT trate los datos de este tracker (pueden incluir información de salud) para responderme. <span style="color: #e74c3c;">*</span></span></label>
                        </div>
                        <div style="margin-bottom: 25px; font-size: 0.9em; color: #333; text-align:left;">
                            <label style="display:flex; gap:8px; align-items:flex-start; cursor:pointer;"><input type="checkbox" id="coachComunidad" style="margin-top:3px;"><span>Quiero unirme a la Comunidad ROAFIT y recibir emails con contenido y herramientas gratuitas (opcional).</span></label>
                        </div>
                        <input type="text" id="coachHoney" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:0;height:0;opacity:0">
                        <div style="margin-bottom:20px; color:#333;">
                            <label for="coachPreview" style="display:block; margin-bottom:8px; font-weight:500;">Resumen que recibirá ROAFIT</label>
                            <textarea id="coachPreview" readonly rows="6" style="width:100%; padding:12px; border:2px solid #e0e0e0; border-radius:8px; font:inherit; font-size:16px; color:#333; background:#f7f7f7;"></textarea>
                            <small style="display:block; margin-top:8px;">Se envía un resumen breve. Los registros completos permanecen guardados en tu navegador. Los puntos suspensivos indican texto abreviado.</small>
                        </div>
                        
                        <button type="submit" id="sendCoachBtn" style="background: linear-gradient(135deg, #F2CB05 0%, #ffd700 100%); color: #1a1a1a; border: none; padding: 15px 30px; font-size: 1.1em; font-weight: bold; border-radius: 10px; cursor: pointer; width: 100%;">
                            Enviar Datos
                        </button>
                    </form>
                    
                    <div id="coachSuccessMsg" style="display: none; background: #10b981; color: white; padding: 20px; border-radius: 10px; text-align: center; margin-top: 20px;">
                        <h3 style="margin-bottom: 10px;">Solicitud enviada</h3>
                        <p style="margin: 0;">El formulario ha aceptado tu solicitud. Si recibes una confirmación por correo, revisa también la carpeta de spam.</p>
                        <p style="margin-top: 10px; font-size: 0.9em; opacity: 0.9;">¡Gracias por tu interés!</p>
                    </div>
                    
                    <div id="coachErrorMsg" style="display: none; background: #e74c3c; color: white; padding: 20px; border-radius: 10px; text-align: center; margin-top: 20px;">
                        <h3 style="margin-bottom: 10px;">Error al enviar</h3>
                        <p style="margin: 0;">Hubo un problema. Por favor, intenta de nuevo o contáctame por Instagram.</p>
                    </div>
                </div>
            </div>
            
            <style>
                @keyframes slideIn {
                    from {
                        transform: translateY(-50px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }
            </style>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer);
        
        // Event listeners para cerrar modal
        document.getElementById('closeModal').addEventListener('click', closeCoachModal);
        document.getElementById('coachModal').addEventListener('click', function(e) {
            if (e.target.id === 'coachModal') {
                closeCoachModal();
            }
        });
        
        // Event listener para el formulario
        document.getElementById('coachContactForm').addEventListener('submit', handleCoachFormSubmit);
        document.getElementById('coachContactForm').addEventListener('input', refreshPreview);
    }

    // Abrir modal
    function openCoachModal() {
        refreshPreview();
        document.getElementById('coachModal').style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    // Cerrar modal
    function closeCoachModal() {
        document.getElementById('coachModal').style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    // Exportar datos del tracker actual
    function exportTrackerData(trackerType) {
        const data = exportTrackerDataObject(trackerType);
        return JSON.stringify(data, null, 2);
    }
    
    // Exportar datos del tracker como objeto
    function exportTrackerDataObject(trackerType) {
        const data = {
            trackerType: trackerType,
            fecha: new Date().toLocaleString('es-ES'),
            datos: {},
            resumen: ''
        };
        
        // Obtener datos del localStorage según el tipo de tracker
        switch(trackerType) {
            case 'habitos':
                const habitData = JSON.parse(localStorage.getItem('fitnessTracker') || '{}');
                data.datos = habitData;
                data.resumen = crearResumenHabitos(habitData);
                break;
            case 'entrenamiento':
                const workoutData = JSON.parse(localStorage.getItem('gymWorkoutTracker') || '{}');
                data.datos = workoutData;
                data.resumen = crearResumenEntrenamiento(workoutData);
                break;
            case 'nutricion':
                const nutritionData = window.RoafitNutritionTracker
                    ? window.RoafitNutritionTracker.getCurrentData()
                    : JSON.parse(localStorage.getItem('nutritionTracker') || '{}');
                data.datos = nutritionData;
                data.resumen = crearResumenNutricion(nutritionData);
                break;
            case 'calorias':
                const calorieData = window.RoafitCalorieCalculator
                    ? window.RoafitCalorieCalculator.getCurrentData()
                    : JSON.parse(localStorage.getItem('calorieData') || '{}');
                data.datos = calorieData;
                data.resumen = crearResumenCalorias(calorieData);
                break;
            default:
                data.datos = { mensaje: 'Datos del tracker' };
                data.resumen = 'Interesado en el servicio';
        }
        
        return data;
    }
    
    const shortText = (value, limit) => {
        const text = String(value ?? '').replace(/\s+/g, ' ').trim();
        if (text.length <= limit) return text;
        let part = text.slice(0, Math.max(0, limit - 1));
        if (/[\uD800-\uDBFF]$/.test(part)) part = part.slice(0, -1);
        return part + '…';
    };

    function crearResumenHabitos(habitData) {
        const checks = habitData && habitData.checks || {};
        const lines = ['HÁBITOS · cuatro semanas por estrategia'];
        const labels = ['Regla de los 2 minutos', 'Imperfección productiva', 'Ancla de hábitos'];
        labels.forEach((name, i) => {
            const weeks = [1, 2, 3, 4].map(w => Object.keys(checks).filter(k =>
                new RegExp('^' + (i + 1) + '-' + w + '-[0-6]$').test(k) && checks[k] === true).length);
            if (weeks.some(Boolean)) lines.push(name + ': S1 ' + weeks[0] + '/7, S2 ' + weeks[1] + '/7, S3 ' + weeks[2] + '/7, S4 ' + weeks[3] + '/7');
        });
        if (habitData && habitData.anchor && (habitData.anchor.cue || habitData.anchor.action)) {
            lines.push('Ancla: después de ' + shortText(habitData.anchor.cue, 70) + ', hago ' + shortText(habitData.anchor.action, 70));
        }
        if (habitData && habitData.notes && habitData.notes.trim()) lines.push('Reflexión: ' + shortText(habitData.notes, 140));
        return lines.length > 1 ? lines.join('\n') : 'HÁBITOS · Sin datos registrados';
    }

    function crearResumenEntrenamiento(workoutData) {
        let selection;
        try { selection = JSON.parse(localStorage.getItem('gymWorkoutSession') || '{}'); } catch (e) { selection = {}; }
        const selectedWeek = Number(selection && selection.week);
        const selectedDay = selection && selection.day;
        const weekNumber = selectedWeek >= 1 && selectedWeek <= 5 && workoutData[selectedWeek] ? selectedWeek :
            Object.keys(workoutData).filter(k => /^\d+$/.test(k)).sort((a,b) => Number(a)-Number(b))[0];
        const week = workoutData[weekNumber];
        if (!week) return 'ENTRENAMIENTO · Sin datos registrados';
        const dayKey = ['day1', 'day2', 'day3'].includes(selectedDay) ? selectedDay : 'day1';
        const day = week[dayKey];
        if (!day || !Array.isArray(day.exercises)) return 'ENTRENAMIENTO · Sin sesión registrada';
        const routines = window.RoafitWorkoutRoutines;
        const routine = routines && routines[week.rutina || 'torso-pierna'];
        const names = {'torso-pierna':'Torso / Pierna',fullbody:'Full body',express:'Express 20 min',casa:'En casa'};
        const lines = ['ENTRENAMIENTO · Semana ' + (Number(weekNumber) === 5 ? '5+' : weekNumber) + ' · Día ' + dayKey.slice(-1) + ' · ' + (names[week.rutina] || 'Torso / Pierna') + (day.finished ? ' · Sesión cerrada' : ' · En curso')];
        day.exercises.forEach((exercise, i) => {
            const series = Array.isArray(exercise.series) ? exercise.series : [];
            const populated = series.some(s => s.done === true || s.restSeconds !== undefined || String(s.reps ?? '').trim() || String(s.weight ?? '').trim());
            if (!populated && !exercise.name && !exercise.comments) return;
            const planned = Math.max(exercise.plannedCount || (week.rutina === 'express' ? 2 : 4), series.reduce((n,s,j) => s.done === true || String(s.reps ?? '').trim() || String(s.weight ?? '').trim() || s.restSeconds !== undefined ? j+1 : n, 0));
            const done = series.filter(s => s.done === true).length;
            const name = exercise.name || routine && routine.days[dayKey].exercises[i] || 'Ejercicio ' + (i+1);
            let line = (i+1) + '. ' + shortText(name, 28) + ': ' + done + '/' + planned + ' series registradas';
            const rests = series.map((s,j) => Number.isInteger(s.restSeconds) ? 'S' + (j+1) + '=' + s.restSeconds + 's' : '').filter(Boolean);
            if (rests.length) line += '; descanso ' + rests.join(',');
            const entries = series.map((s,j) => String(s.reps ?? '').trim() || String(s.weight ?? '').trim() ?
                'S' + (j+1) + (s.done === true ? '' : ' pendiente') + ' ' + shortText(s.reps, 20) + ' × ' + shortText(s.weight, 32) : '').filter(Boolean);
            if (entries.length) line += '; ' + entries.join(', ');
            if (exercise.comments) line += '; nota ' + shortText(exercise.comments, 70);
            lines.push(line);
        });
        if (week.cardio && week.cardio.trim()) lines.push('Cardio: ' + shortText(week.cardio, 90));
        if (week.notes && week.notes.trim()) lines.push('Nota semanal: ' + shortText(week.notes, 90));
        if (lines.length === 1) lines.push('Sin series registradas en esta sesión');
        return lines.join('\n');
    }

    // Crear resumen legible de la calculadora de calorías
    function crearResumenCalorias(calorieData) {
        if (!calorieData || !calorieData.tdee) {
            return 'Sin datos calculados';
        }
        
        const objetivos = { grasa: 'Bajar grasa', musculo: 'Ganar músculo', mantener: 'Mantener peso' };
        // La cifra que ve la persona va primero para preservarla al compactar a 490 caracteres.
        let resumen = 'CALORÍAS · ' + (objetivos[calorieData.objetivo] || 'Objetivo por revisar');
        if (Number.isFinite(calorieData.recomendada)) {
            resumen += ' · Orientación: ' + calorieData.recomendada + ' kcal/día';
        } else {
            resumen += ' · Cálculo anterior: requiere actualizar';
        }
        resumen += ' · Mantenimiento estimado: ' + calorieData.tdee + ' kcal/día';
        if (calorieData.proteina) resumen += ' · Proteína si entrena: ' + calorieData.proteina.min + '–' + calorieData.proteina.max + ' g/día';
        resumen += ' · ' + calorieData.edad + ' años, ' + calorieData.peso + ' kg, ' + calorieData.altura + ' cm';
        resumen += ' · Sexo fórmula: ' + (calorieData.sexo === 'hombre' ? 'hombre' : 'mujer');
        resumen += ' · Actividad: ' + calorieData.actividad + ' · ' + calorieData.fecha;

        return resumen;
    }
    
    function currentTrackerType() {
        const path = window.location.pathname;
        if (/habitos/i.test(path)) return 'habitos';
        if (/entrenamiento/i.test(path)) return 'entrenamiento';
        if (/alimentacion|nutricion/i.test(path)) return 'nutricion';
        if (/calorias/i.test(path)) return 'calorias';
        return 'general';
    }

    // Reparte el límite entre las líneas: un objetivo largo no elimina los siguientes.
    function compactSummary(summary, budget) {
        const lines = String(summary).split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!lines.length) throw new Error('No hay resumen disponible.');
        if (lines.join(' | ').length <= budget) return lines.join(' | ');
        if (lines.length === 1) return shortText(lines[0], budget);
        const header = shortText(lines.shift(), Math.min(100, Math.floor(budget / 3)));
        let remaining = budget - header.length - lines.length * 3;
        const sizes = lines.map(() => 0);
        while (remaining > 0) {
            let assigned = false;
            lines.forEach((line, i) => {
                if (remaining > 0 && sizes[i] < line.length) { sizes[i]++; remaining--; assigned = true; }
            });
            if (!assigned) break;
        }
        return [header, ...lines.map((line, i) => shortText(line, sizes[i]))].join(' | ');
    }

    function buildCoachMessage() {
        const type = currentTrackerType();
        const data = exportTrackerDataObject(type);
        const goal = shortText(document.getElementById('coachObjetivo').value, 60);
        const whatsapp = shortText(document.getElementById('coachWhatsapp').value, 30);
        const prefix = '[' + ORIGEN_POR_TIPO[type] + '] ';
        const suffix = (goal ? ' | Objetivo: ' + goal : '') + (whatsapp ? ' | WA: ' + whatsapp : '');
        const message = prefix + compactSummary(data.resumen, 490 - prefix.length - suffix.length) + suffix;
        if (message.length > 490) throw new Error('El resumen supera el límite de envío.');
        return message;
    }

    function refreshPreview() {
        try {
            document.getElementById('coachPreview').value = buildCoachMessage();
            document.getElementById('sendCoachBtn').disabled = sending;
        } catch (e) {
            document.getElementById('coachPreview').value = 'No se pudo preparar el resumen. Revisa el registro antes de enviarlo.';
            document.getElementById('sendCoachBtn').disabled = true;
        }
    }

    // Crear resumen legible de objetivos nutricionales
    function crearResumenNutricion(nutritionData) {
        if (!nutritionData) return 'Sin objetivos registrados';
        let week, label;
        if (nutritionData.version === 2 && Array.isArray(nutritionData.weeks)) {
            week = nutritionData.weeks.find(w => w.id === nutritionData.currentWeek);
            label = week && window.RoafitNutritionModel ? window.RoafitNutritionModel.range(week) : 'Semana seleccionada';
        } else {
            const keys = Object.keys(nutritionData).filter(k => /^\d+$/.test(k)).sort((a, b) => Number(b) - Number(a));
            const selected = String(window.currentWeek || '');
            const key = keys.includes(selected) ? selected : keys[0];
            week = nutritionData[key]; label = 'Semana ' + key + ' sin fecha';
        }
        if (!week || !Array.isArray(week.objectives)) return 'Sin objetivos registrados';
        const goals = week.objectives.filter(o => o.text && o.text.trim());
        if (!goals.length) return 'Sin objetivos registrados en la semana visible';
        const short = (text, max) => {
            const value = String(text).replace(/\s+/g, ' ').trim();
            return value.length > max ? value.slice(0, max - 1) + '…' : value;
        };
        let resumen = 'NUTRICIÓN · ' + label;
        goals.forEach((o, i) => {
            const full = o.days.filter(Boolean).length;
            const minimal = Array.isArray(o.minimumDays) ? o.minimumDays.filter(Boolean).length : 0;
            resumen += '\n' + (i + 1) + '. ' + short(o.text, 45) + ': ' + (full + minimal) + '/' + (o.target || 7) + ' días';
            if (minimal) resumen += ' (' + minimal + ' mínima)';
        });
        if (week.notes && week.notes.trim()) resumen += '\nNota: ' + short(week.notes, 60);
        return resumen;
    }

    // Manejar envío del formulario
    function handleCoachFormSubmit(e) {
        e.preventDefault();
        const contactForm = document.getElementById('coachContactForm');
        if (sending || document.getElementById('sendCoachBtn').disabled || !contactForm.reportValidity() || !document.getElementById('coachConsent').checked) return;
        if (window.RoafitCalorieCalculator && !window.RoafitCalorieCalculator.getCurrentData()) {
            closeCoachModal();
            document.getElementById('formStatus').textContent = 'Actualiza el cálculo antes de enviar tus datos.';
            document.getElementById('calorieForm').scrollIntoView({ behavior: 'smooth' });
            return;
        }
        if (window.RoafitNutritionTracker) {
            const nutrition = window.RoafitNutritionTracker.getCurrentData();
            const week = nutrition && nutrition.weeks.find(w => w.id === nutrition.currentWeek);
            if (!week || !week.objectives.some(o => o.text.trim())) {
                closeCoachModal();
                document.getElementById('storageStatus').textContent = 'Añade un objetivo a la semana visible antes de enviar el registro.';
                return;
            }
        }
        const submitBtn = document.getElementById('sendCoachBtn');
        if (document.getElementById('coachHoney').value) return;
        let mensaje;
        try { mensaje = buildCoachMessage(); } catch (error) { refreshPreview(); return; }
        document.getElementById('coachPreview').value = mensaje;
        submitBtn.disabled = true;
        sending = true;
        submitBtn.textContent = 'Enviando...';

        const nombre = document.getElementById('coachNombre').value.trim();
        const email = document.getElementById('coachEmail').value.trim();
        const comunidad = document.getElementById('coachComunidad').checked;

        const fd = new FormData();
        fd.append('EMAIL', email); fd.append('NOMBRE', nombre); fd.append('MENSAJE', mensaje);
        fd.append('email_address_check', ''); fd.append('locale', 'es');

        const ok = function() {
            sending = false;
            document.getElementById('coachContactForm').style.display = 'none';
            document.getElementById('coachSuccessMsg').style.display = 'block';
            submitBtn.disabled = false; submitBtn.textContent = 'Enviar Datos';
            setTimeout(function() {
                closeCoachModal();
                document.getElementById('coachContactForm').reset();
                document.getElementById('coachContactForm').style.display = 'block';
                document.getElementById('coachSuccessMsg').style.display = 'none';
            }, 4000);
        };
        const fail = function() {
            sending = false;
            submitBtn.disabled = false; submitBtn.textContent = 'Enviar Datos';
            document.getElementById('coachErrorMsg').style.display = 'block';
            setTimeout(function() { document.getElementById('coachErrorMsg').style.display = 'none'; }, 5000);
        };
        fetch(comunidad ? BREVO_FORMS.comunidad : BREVO_FORMS.base, { method: 'POST', body: fd, credentials: 'omit' })
            .then(function(r) { if (!r.ok) throw new Error('No se confirmó el envío'); return r.json(); })
            .then(function(j) { if (j && j.success === true) ok(); else fail(); })
            .catch(fail);
    }

    // Función de inicialización pública
    window.RoafitCoachSender = {
        init: function(buttonContainerId) {
            
            // Crear y añadir botón
            const container = document.getElementById(buttonContainerId);
            if (container) {
                const button = createCoachButton();
                container.appendChild(button);
            }
            
            // Crear modal
            createCoachModal();
        }
    };
})();
