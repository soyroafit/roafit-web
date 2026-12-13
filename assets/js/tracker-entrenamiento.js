(function(){
    'use strict';
    const M=window.RoafitWorkoutModel,R=window.RoafitWorkoutRoutines;
    const KEY='gymWorkoutTracker', UI='gymWorkoutSession', ORIGINAL='gymWorkoutTracker_before_session', BEFORE='gymWorkoutTracker_before_replace_session';
    const $=id=>document.getElementById(id), esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    let data,u,raw=null,sessionRaw=null,locked=false,dirty=false,originalBacked=false,sessionBacked=false,audioContext=null;
    const week=()=>data[u.week],day=()=>week()[u.day],routine=()=>R[week().rutina],definition=()=>routine().days[u.day];
    const name=i=>day().exercises[i].name || definition().exercises[i];
    function message(text){$('trainingStatus').textContent=text;}
    function coach(){const b=$('sendToCoachBtn');if(b){b.disabled=locked||dirty;b.title=b.disabled?'Guarda o exporta tus cambios antes de compartir.':'';}}
    function failure(){dirty=true;$('trainingSave').textContent='Cambios sin guardar';message('No se pudo guardar en tu navegador. Exporta una copia de tus cambios antes de cerrar.');coach();}
    function saveUI(){try{if(sessionRaw&&!sessionBacked){localStorage.setItem('gymWorkoutSession_before_inline_rest',sessionRaw);sessionBacked=true;}localStorage.setItem(UI,JSON.stringify(u));return true;}catch(e){failure();return false;}}
    function save(){
        dirty=true;
        if(locked){message('El registro anterior se conserva sin sobrescribir. Descarga su copia y restaura un archivo válido antes de guardar.');coach();return false;}
        try{
            if(raw&&!originalBacked){localStorage.setItem(ORIGINAL,raw);originalBacked=true;$('downloadOriginal').hidden=false;}
            localStorage.setItem(KEY,JSON.stringify(data));
            if(!saveUI())return false;
            dirty=false;$('trainingSave').textContent='Guardado en tu navegador';message('');coach();return true;
        }catch(e){failure();return false;}
    }
    function load(){
        u=M.ui(null);
        try{raw=localStorage.getItem(KEY);data=M.normalize(raw?JSON.parse(raw):{});originalBacked=!!localStorage.getItem(ORIGINAL);$('downloadOriginal').hidden=!(originalBacked||localStorage.getItem(BEFORE));}
        catch(e){data=M.normalize({});locked=true;$('downloadOriginal').hidden=!raw;message('No se pudo leer el registro anterior. Se conserva sin sobrescribir: descarga su copia antes de continuar.');}
        try{sessionRaw=localStorage.getItem(UI);sessionBacked=!!localStorage.getItem('gymWorkoutSession_before_inline_rest');u=M.ui(JSON.parse(sessionRaw||'null'));}catch(e){message('La selección de sesión no se pudo recuperar. Tus registros de entrenamiento se conservan.');}
    }
    function completion(w){return ['day1','day2'].filter(k=>M.progress(w[k]).complete).length;}
    function navigation(){
        window.currentWeek=u.week;
        $('routineSelector').innerHTML=Object.entries(R).map(([k,r])=>'<button type="button" class="week-btn '+(k===week().rutina?'active':'')+'" data-routine="'+k+'" aria-pressed="'+(k===week().rutina)+'">'+esc(r.name)+'</button>').join('');
        $('routineDesc').textContent=routine().desc;
        const chosen=u.routineChosen||M.hasWork(week());$('routineSetupLabel').textContent=chosen?'Tu rutina elegida: '+routine().name:'Elegir mi rutina';$('routineWelcome').hidden=!chosen;
        $('weekSelector').innerHTML=[1,2,3,4,5].map(n=>'<button type="button" class="week-btn '+(u.week===n?'active':'')+'" data-week="'+n+'" aria-pressed="'+(u.week===n)+'">Semana '+n+(n===5?'+':'')+'<small>'+completion(data[n])+'/2 sesiones</small></button>').join('');
        $('daySelector').innerHTML=['day1','day2','day3'].map((k,i)=>'<button type="button" class="week-btn '+(u.day===k?'active':'')+'" data-day="'+k+'" aria-pressed="'+(u.day===k)+'">'+(i<2?'Día '+(i+1)+' · '+esc(routine().short[i]):'Día 3 · Opcional')+(M.progress(week()[k]).complete?' · Completo':'')+'</button>').join('');
        $('sessionTitle').textContent=definition().title;
        $('sessionContext').textContent=routine().name+' · Semana '+u.week+(u.week===5?'+':'');
        $('sessionTips').textContent=definition().tips;

    }
    function stats(){
        const p=M.progress(day()),program=M.program(data);
        $('sessionProgress').max=p.total;$('sessionProgress').value=p.done;
        $('sessionProgressText').textContent=p.done+' de '+p.total+' series · '+p.exercises+' de 4 ejercicios completos';
        $('programProgress').max=10;$('programProgress').value=program.done;
        $('programProgressText').textContent=program.complete?'Has completado las cinco semanas del programa. ¡Objetivo logrado! Puedes seguir usando la semana 5+.':program.done+' de 10 sesiones base completas · cinco semanas a tu ritmo';
        $('sessionSummaryTitle').textContent=day().finished?'Tu sesión registrada':'Así va tu sesión';
        $('sessionSummaryList').innerHTML=day().exercises.map((e,i)=>{const done=e.series.slice(0,M.count(e)).filter(s=>s.done).length;return '<li><span class="'+(done===M.count(e)?'register-check':'pending-dot')+'" aria-hidden="true"></span> '+esc(name(i))+' <strong>'+done+'/'+M.count(e)+' series</strong></li>';}).join('');
        $('finishSession').textContent=day().finished?'Sesión registrada':'Terminar sesión';
        $('sessionOutcome').textContent=day().finished?(p.done===p.total?'Has completado todas las series previstas.':'Sesión cerrada con '+p.done+' de '+p.total+' series. Lo realizado cuenta; puedes retomarla cuando quieras.'):'Marca solo las series que hayas realizado. Puedes terminar aunque hayas adaptado la sesión.';
        $('resumeSession').hidden=!day().finished;
        $('weekNotes').value=week().notes;$('cardioNotes').value=week().cardio;
        coach();
    }
    function activeHere(){return u.timer&&u.timer.week===u.week&&u.timer.day===u.day;}
    function activeSet(i,j){return activeHere()&&u.timer.exercise===i&&u.timer.series===j;}
    function clock(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
    function duration(n){return n>=60?Math.floor(n/60)+' min '+n%60+' s':n+' s';}
    function nextLabel(i,j){return j+1<M.count(day().exercises[i])?'Empezar serie '+(j+2):i<3?'Empezar siguiente ejercicio':'Terminar descanso';}
    function render(open,focus){
        navigation();
        $('workoutContent').innerHTML=day().exercises.map((e,i)=>{
            const n=M.count(e),done=e.series.slice(0,n).filter(s=>s.done).length;
            const seconds=/plancha|segundos/i.test(definition().exercises[i]);
            const expanded=open?open.includes(String(i)):i===(activeHere()?u.timer.exercise:day().exercises.findIndex(x=>x.series.slice(0,M.count(x)).some(s=>!s.done)));
            let html='<section class="exercise-card" data-card="'+i+'"><div class="exercise-top"><span class="exercise-number">'+(i+1)+'</span><label class="session-sr-only" for="exerciseName'+i+'">Ejercicio '+(i+1)+'</label><input id="exerciseName'+i+'" class="exercise-name-input" data-field="name" data-exercise="'+i+'" value="'+esc(e.name)+'" placeholder="Ej.: '+esc(definition().exercises[i])+'"><button type="button" class="exercise-toggle" data-toggle="'+i+'" aria-expanded="'+expanded+'" aria-controls="exerciseBody'+i+'" aria-label="Series del ejercicio '+(i+1)+'">'+(expanded?'−':'+')+'</button></div><div class="exercise-body" id="exerciseBody'+i+'" '+(expanded?'':'hidden')+'><div class="session-series-choice"><label for="seriesCount'+i+'">Series</label><input id="seriesCount'+i+'" type="number" min="1" max="20" step="1" data-field="count" data-exercise="'+i+'" value="'+n+'"><small>'+done+'/'+n+' registradas</small></div>';
            for(let j=0;j<n;j++){
                const v=e.series[j],prefix=i+'-'+j,active=activeSet(i,j);
                html+='<div class="session-set '+(v.done?'is-done':'')+'" id="set-'+prefix+'"><strong class="set-title">Serie '+(j+1)+'</strong><label for="reps-'+prefix+'">'+(seconds?'Tiempo (s)':'Repeticiones')+'<input id="reps-'+prefix+'" inputmode="numeric" data-field="reps" data-exercise="'+i+'" data-series="'+j+'" value="'+esc(v.reps)+'" placeholder="'+(seconds?'Ej.: 30':'Ej.: 10')+'"></label><label for="weight-'+prefix+'">Peso<input id="weight-'+prefix+'" type="text" data-field="weight" data-exercise="'+i+'" data-series="'+j+'" value="'+esc(v.weight)+'" placeholder="Ej.: 10 kg"></label></div>';
                if(v.done){
                    html+='<div class="registered-line"><span class="register-check" aria-hidden="true"></span><strong>Serie registrada</strong><button type="button" class="text-action" data-undo="'+i+'" data-series="'+j+'">Corregir</button></div>';
                    if(active)html+='<div class="inline-rest" id="rest-'+prefix+'"><div><span>Descanso</span><output id="restClock" aria-live="off" aria-label="Descanso restante">'+clock(M.remaining(u.timer))+'</output></div><div class="countdown-actions"><button type="button" class="text-action" data-add-rest="true">+30 s</button><button type="button" class="rest-next" data-stop-rest="true">'+nextLabel(i,j)+'</button></div><small class="rest-sound-note">Aviso sonoro al terminar, si tu navegador lo permite.</small></div>';
                    else if(v.restSeconds!==undefined)html+='<div class="saved-rest"><div><span>Descanso guardado</span><strong>'+esc(duration(v.restSeconds))+'</strong></div><button type="button" class="text-action" data-edit-rest="'+i+'" data-series="'+j+'">Editar</button><button type="button" class="rest-next" data-next-set="'+i+'" data-series="'+j+'">'+nextLabel(i,j)+'</button><div class="rest-editor" id="restEditor-'+prefix+'" hidden><label for="restValue-'+prefix+'">Descanso en segundos<input id="restValue-'+prefix+'" type="number" min="0" max="31536000" step="1" value="'+v.restSeconds+'"></label><button type="button" class="text-action" data-save-rest="'+i+'" data-series="'+j+'">Guardar</button></div></div>';
                    else html+='<div class="rest-empty"><button type="button" class="text-action" data-start-rest="'+i+'" data-series="'+j+'">Iniciar descanso</button></div>';
                }else html+='<div class="set-actions"><button type="button" class="register-rest" id="register-'+prefix+'" data-register="'+i+'" data-series="'+j+'" data-with-rest="yes">Registrar y descansar</button><button type="button" class="text-action" data-register="'+i+'" data-series="'+j+'" data-with-rest="no">Solo registrar</button></div>';
            }
            return html+'<details class="exercise-notes"><summary>Notas del ejercicio</summary><label class="session-sr-only" for="comments'+i+'">Notas del ejercicio '+(i+1)+'</label><textarea id="comments'+i+'" data-field="comments" data-exercise="'+i+'" placeholder="Técnica, sensaciones o una adaptación…">'+esc(e.comments)+'</textarea></details></div></section>';
        }).join('');
        stats();tick();if(focus&&$(focus))$(focus).focus({preventScroll:true});
    }
    function openCards(){return Array.from(document.querySelectorAll('#workoutContent .exercise-body:not([hidden])')).map(e=>e.closest('[data-card]').dataset.card);}
    function prepareSound(){
        try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;if(!audioContext)audioContext=new Audio();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});}catch(e){audioContext=null;}
    }
    function playSound(){
        if(!audioContext||audioContext.state!=='running')return false;
        try{for(let i=0;i<3;i++){const osc=audioContext.createOscillator(),gain=audioContext.createGain(),at=audioContext.currentTime+i*.24;osc.type='sine';osc.frequency.setValueAtTime(880,at);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.12,at+.015);gain.gain.exponentialRampToValueAtTime(.0001,at+.17);osc.connect(gain);gain.connect(audioContext.destination);osc.start(at);osc.stop(at+.18);}return true;}catch(e){return false;}
    }
    function stopRest(automatic=false){
        if(!u.timer)return true;const t=u.timer,ex=data[t.week]?.[t.day]?.exercises[t.exercise],set=ex?.series[t.series];
        if(set){set.restSeconds=t.mode==='countdown'?(automatic?t.duration:Math.min(t.duration,M.elapsed(t))):M.elapsed(t);set.restTimerCompletedAt=t.startedAt;}
        u.timer=null;return save();
    }
    function startRest(i,j){
        prepareSound();const previous=day().exercises[i].series[j].restTimerCompletedAt,startedAt=Math.max(Date.now(),Number.isFinite(previous)?previous+1:0);u.timer={mode:'countdown',startedAt,endAt:startedAt+90000,duration:90,week:u.week,day:u.day,exercise:i,series:j};$('restNotice').textContent='';
    }
    function tick(){
        const t=u.timer;
        if(t&&t.mode==='countdown'&&M.remaining(t)===0){
            const open=openCards(),focus=document.activeElement?.id,saved=stopRest(true),sounded=playSound();render(open,focus);$('restNotice').textContent='Descanso terminado.'+(saved?' Se guardó automáticamente.':' Exporta tus cambios si el navegador no permite guardarlos.')+(sounded?'':' El aviso sonoro no está disponible en este momento.');return;
        }
        const other=t&&!activeHere();$('otherRest').hidden=!other;
        if(other)$('otherRestText').textContent='Descanso en curso · Semana '+t.week+' · Día '+t.day.slice(-1)+' · '+clock(M.remaining(t));
        const output=$('restClock');if(output&&activeHere())output.textContent=clock(M.remaining(t));
    }
    function download(raw,name){const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
    function backup(){try{localStorage.setItem(BEFORE,locked&&raw?raw:JSON.stringify(data));$('downloadOriginal').hidden=false;return true;}catch(e){message('No se pudo crear el respaldo. Exporta una copia antes de reemplazar el registro.');return false;}}
    load();
    $('routineSelector').addEventListener('click',e=>{
        const b=e.target.closest('[data-routine]');if(!b)return;const key=b.dataset.routine;if(key===week().rutina){u.routineChosen=true;saveUI();render();$('routineSetup').open=false;return;}
        if(M.hasWork(week())&&!confirm('¿Cambiar las propuestas de esta semana? Se conservarán tus ejercicios, datos y marcas ya registrados. Las semanas vacías usarán la nueva rutina.'))return;
        if(u.timer&&!stopRest())return;u.routineChosen=true;const previous=routine();
        for(const d of ['day1','day2','day3'])week()[d].exercises.forEach((ex,i)=>{if(!ex.name&&(ex.comments||M.floor(ex)>0))ex.name=previous.days[d].exercises[i];});
        for(let n=1;n<=5;n++)if(n===u.week||!M.hasWork(data[n])){data[n].rutina=key;for(const d of ['day1','day2','day3'])for(const ex of data[n][d].exercises)if(!ex.name&&!ex.comments&&M.floor(ex)===0)ex.plannedCount=M.planned(key);}
        save();render();$('routineSetup').open=false;
    });
    $('weekSelector').addEventListener('click',e=>{const b=e.target.closest('[data-week]');if(b){u.week=Number(b.dataset.week);saveUI();render();}});
    $('daySelector').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(b){u.day=b.dataset.day;saveUI();render();}});
    $('workoutContent').addEventListener('input',e=>{
        const field=e.target.dataset.field;if(!['name','comments','reps','weight'].includes(field))return;
        const ex=day().exercises[Number(e.target.dataset.exercise)];
        if(field==='name'||field==='comments')ex[field]=e.target.value;
        else ex.series[Number(e.target.dataset.series)][field]=e.target.value;
        save();stats();
    });
    $('workoutContent').addEventListener('change',e=>{
        if(e.target.dataset.field!=='count')return;const open=openCards();
        try{M.resize(day().exercises[Number(e.target.dataset.exercise)],Number(e.target.value));day().finished=false;save();}catch(err){message(err.message);}
        render(open);
    });
    $('workoutContent').addEventListener('click',e=>{
        const toggle=e.target.closest('[data-toggle]');if(toggle){const body=$('exerciseBody'+toggle.dataset.toggle);body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden));toggle.textContent=body.hidden?'+':'−';return;}
        const edit=e.target.closest('[data-edit-rest]');if(edit){const id=edit.dataset.editRest+'-'+edit.dataset.series;$('restEditor-'+id).hidden=false;$('restValue-'+id).focus();return;}
        const saveRest=e.target.closest('[data-save-rest]');if(saveRest){const i=Number(saveRest.dataset.saveRest),j=Number(saveRest.dataset.series),input=$('restValue-'+i+'-'+j),n=Number(input.value);if(!input.value.trim()||!Number.isInteger(n)||n<0||n>31536000){message('Anota un descanso válido en segundos.');input.focus();return;}day().exercises[i].series[j].restSeconds=n;const open=openCards();save();render(open);return;}
        const add=e.target.closest('[data-add-rest]');if(add){if(!u.timer)return;prepareSound();if(M.remaining(u.timer)===0){tick();return;}if(u.timer.duration<1800){u.timer.duration+=30;u.timer.endAt+=30000;saveUI();tick();}return;}
        const nextButton=e.target.closest('[data-next-set]');if(nextButton){const i=Number(nextButton.dataset.nextSet),j=Number(nextButton.dataset.series),open=openCards(),next=j+1<M.count(day().exercises[i])?'reps-'+i+'-'+(j+1):i<3?'exerciseName'+(i+1):'finishSession';if(j+1>=M.count(day().exercises[i])&&i<3)open.push(String(i+1));render(open);if($(next)){$(next).focus();$(next).scrollIntoView({block:'center',behavior:'smooth'});}return;}
        const stop=e.target.closest('[data-stop-rest]');if(stop){const t=u.timer;if(!t)return;const open=openCards(),next=t.series+1<M.count(day().exercises[t.exercise])?'reps-'+t.exercise+'-'+(t.series+1):t.exercise<3?'exerciseName'+(t.exercise+1):'finishSession';if(t.series+1>=M.count(day().exercises[t.exercise])&&t.exercise<3)open.push(String(t.exercise+1));stopRest();render(open);if($(next)){const body=$(next).closest('.exercise-body');if(body)body.hidden=false;$(next).focus();$(next).scrollIntoView({block:'center',behavior:'smooth'});}return;}
        const b=e.target.closest('[data-register], [data-start-rest], [data-undo]');if(!b)return;
        const i=Number(b.dataset.register??b.dataset.startRest??b.dataset.undo),j=Number(b.dataset.series),set=day().exercises[i].series[j],open=openCards();
        if(b.dataset.undo!==undefined){if(activeSet(i,j)&&!stopRest())return;set.done=false;day().finished=false;save();render(open,'register-'+i+'-'+j);return;}
        if(b.dataset.register!==undefined){
            for(const field of ['reps','weight'])if(!String(set[field]??'').trim()){message('Anota '+(field==='reps'?'las repeticiones o el tiempo':'el peso (puedes escribir «peso corporal»)')+' antes de registrar la serie.');$(field+'-'+i+'-'+j).focus();return;}
            if(u.timer&&!stopRest())return;
            set.done=true;day().finished=false;u.routineChosen=true;
            if(b.dataset.withRest==='yes')startRest(i,j);
            save();render(open);if(activeSet(i,j))$('rest-'+i+'-'+j).scrollIntoView({block:'center',behavior:'smooth'});
        }else {if(u.timer&&!stopRest())return;startRest(i,j);saveUI();render(open);}
    });
    $('finishSession').addEventListener('click',()=>{if(!M.progress(day()).done){message('Registra al menos una serie realizada antes de terminar.');return;}if(activeHere()&&!stopRest())return;day().finished=true;save();navigation();stats();tick();$('sessionSummary').scrollIntoView({behavior:'smooth',block:'center'});});
    $('resumeSession').addEventListener('click',()=>{day().finished=false;save();render();});
    $('returnRest').addEventListener('click',()=>{if(!u.timer)return;const t=u.timer;u.week=t.week;u.day=t.day;saveUI();render([String(t.exercise)]);const block=$('rest-'+t.exercise+'-'+t.series);if(block)block.scrollIntoView({block:'center',behavior:'smooth'});});
    $('weekNotes').addEventListener('input',e=>{week().notes=e.target.value;save();});
    $('cardioNotes').addEventListener('input',e=>{week().cardio=e.target.value;save();});
    $('exportWorkout').addEventListener('click',()=>download(JSON.stringify({type:'roafit-workout',version:2,workouts:data,session:u},null,2),'roafit-entrenamiento.json'));
    $('downloadOriginal').addEventListener('click',()=>{let content=raw;try{content=localStorage.getItem(BEFORE)||localStorage.getItem(ORIGINAL)||raw;}catch(e){}if(content)download(content,'roafit-entrenamiento-anterior.json');});
    $('printWorkout').addEventListener('click',()=>window.print());
    $('importWorkout').addEventListener('click',()=>$('workoutFile').click());
    $('workoutFile').addEventListener('change',async e=>{
        const f=e.target.files[0];if(!f)return;
        try{if(f.size>2*1024*1024)throw Error('El archivo supera 2 MB.');const parsed=JSON.parse(await f.text()),wrapped=parsed&&parsed.type==='roafit-workout';if(wrapped&&parsed.version!==2)throw Error('Versión no reconocida.');const restored=M.normalize(wrapped?parsed.workouts:parsed);if(!confirm('¿Restaurar este registro? Reemplazará el abierto y conservará una copia del anterior.'))return;if(!backup())return;localStorage.setItem(KEY,JSON.stringify(restored));data=restored;locked=false;dirty=false;u=M.ui(wrapped?parsed.session:null);u.timer=null;const storedUI=saveUI();render();if(storedUI)message('Registro restaurado. La copia anterior sigue disponible.');}catch(err){message('No se ha podido completar la restauración: '+err.message);}finally{e.target.value='';}
    });
    window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
    document.addEventListener('visibilitychange',tick);
    document.addEventListener('pointerdown',()=>{if(u.timer)prepareSound();},{passive:true});
    document.addEventListener('keydown',e=>{if(u.timer&&(e.key==='Enter'||e.key===' '))prepareSound();});
    if(window.RoafitCoachSender)window.RoafitCoachSender.init('coachButtonContainer');
    if(u.timer&&!data[u.timer.week]?.[u.timer.day]?.exercises[u.timer.exercise]?.series[u.timer.series]?.done)u.timer=null;
    if(u.timer){const previous=data[u.timer.week][u.timer.day].exercises[u.timer.exercise].series[u.timer.series];if(previous.restTimerCompletedAt===u.timer.startedAt){u.timer=null;saveUI();}else if(u.timer.mode==='stopwatch'){stopRest();message('Se conservó el descanso anterior. Los siguientes empiezan en 1:30.');}}
    $('routineSetup').open=!(u.routineChosen||M.hasWork(week()));render();setInterval(tick,250);
})();
