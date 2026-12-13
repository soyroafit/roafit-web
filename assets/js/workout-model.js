(function(root) {
    'use strict';
    const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
    const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
    const keys = ['torso-pierna','fullbody','express','casa'];
    const populated = s => s.done === true || s.restSeconds !== undefined || String(s.reps ?? '').trim() !== '' || String(s.weight ?? '').trim() !== '';
    const floor = e => e.series.reduce((n,s,i) => populated(s) ? i+1 : n, 0);
    const count = e => Math.max(e.plannedCount, floor(e));
    const planned = key => key === 'express' ? 2 : 4;
    function exercise(key) { return {name:'',comments:'',plannedCount:planned(key),series:Array.from({length:4},(_,i)=>({series:i+1,reps:'',weight:'',done:false}))}; }
    function week(key='torso-pierna') {
        return {rutina:key,notes:'',cardio:'',day1:{exercises:Array.from({length:4},()=>exercise(key)),finished:false},day2:{exercises:Array.from({length:4},()=>exercise(key)),finished:false},day3:{exercises:Array.from({length:4},()=>exercise(key)),finished:false}};
    }
    function normalize(value) {
        if (!record(value) || Object.keys(value).length>1000 || Object.keys(value).some(k=>!/^\d{1,6}$/.test(k))) throw Error('El archivo no contiene un registro de entrenamiento compatible.');
        const out=JSON.parse(JSON.stringify(value));
        for (const w of Object.values(out)) {
            if (!record(w) || typeof w.notes!=='string' || typeof w.cardio!=='string') throw Error('Semana no válida.');
            if (w.rutina === undefined) w.rutina='torso-pierna';
            if (!keys.includes(w.rutina)) throw Error('Rutina no reconocida.');
            for (const day of ['day1','day2','day3']) {
                if (!w[day]) w[day]=week(w.rutina)[day];
                const d=w[day];
                if (!record(d) || !Array.isArray(d.exercises) || d.exercises.length!==4 || (d.finished!==undefined && typeof d.finished!=='boolean')) throw Error('Sesión no válida.');
                d.finished=d.finished===true;
                for (const e of d.exercises) {
                    if (!record(e) || typeof e.name!=='string' || typeof e.comments!=='string' || !Array.isArray(e.series) || !e.series.length || e.series.length>20) throw Error('Ejercicio no válido.');
                    for (const s of e.series) {
                        if (!record(s) || ['reps','weight'].some(k=>!(typeof s[k]==='string' || (typeof s[k]==='number' && Number.isFinite(s[k])))) || (s.done!==undefined && typeof s.done!=='boolean')) throw Error('Serie no válida.');
                        s.done=s.done===true;
                        if(s.restSeconds!==undefined&&(!Number.isInteger(s.restSeconds)||s.restSeconds<0||s.restSeconds>31536000))throw Error('Descanso registrado no válido.');
                    }
                    if (e.plannedCount===undefined) e.plannedCount=planned(w.rutina);
                    if (!Number.isInteger(e.plannedCount) || e.plannedCount<1 || e.plannedCount>20) throw Error('Número de series no válido.');
                    e.plannedCount=Math.max(e.plannedCount,floor(e));
                    while(e.series.length<e.plannedCount) e.series.push({series:e.series.length+1,reps:'',weight:'',done:false});
                }
            }
        }
        const fallback=Object.values(out)[0]?.rutina || 'torso-pierna';
        for(let n=1;n<=5;n++) if(!own(out,String(n))) out[n]=week(out[n-1]?.rutina || fallback);
        return out;
    }
    function hasWork(w) { return !!(w.notes.trim() || w.cardio.trim() || ['day1','day2','day3'].some(d=>w[d].finished || w[d].exercises.some(e=>e.name.trim() || e.comments.trim() || e.series.some(populated)))); }
    function progress(day) {
        const total=day.exercises.reduce((n,e)=>n+count(e),0);
        const done=day.exercises.reduce((n,e)=>n+e.series.slice(0,count(e)).filter(s=>s.done).length,0);
        const exercises=day.exercises.filter(e=>e.series.slice(0,count(e)).every(s=>s.done)).length;
        return {done,total,exercises,complete:day.finished && done===total};
    }
    function program(data) { let done=0;for(let n=1;n<=5;n++) for(const d of ['day1','day2']) if(progress(data[n][d]).complete)done++;return {done,total:10,complete:done===10}; }
    function resize(e,n) {
        if(!Number.isInteger(n) || n<1 || n>20)throw Error('Número de series no válido.');
        if(n<floor(e))throw Error('Hay datos o marcas en esas series. Se conservan para no perder tu registro.');
        while(e.series.length<n)e.series.push({series:e.series.length+1,reps:'',weight:'',done:false});
        e.plannedCount=n;
    }
    function ui(value) {
        const out={week:1,day:'day1',routineChosen:false,timer:null};
        if(!record(value))return out;
        if(Number.isInteger(value.week)&&value.week>=1&&value.week<=5)out.week=value.week;
        if(['day1','day2','day3'].includes(value.day))out.day=value.day;
        out.routineChosen=value.routineChosen===true;
        const t=value.timer;
        if(record(t)&&t.mode==='stopwatch'&&Number.isFinite(t.startedAt)&&t.startedAt>0&&Number.isInteger(t.week)&&t.week>=1&&t.week<=5&&['day1','day2','day3'].includes(t.day)&&Number.isInteger(t.exercise)&&t.exercise>=0&&t.exercise<4&&Number.isInteger(t.series)&&t.series>=0&&t.series<20)out.timer={mode:'stopwatch',startedAt:t.startedAt,week:t.week,day:t.day,exercise:t.exercise,series:t.series};
        if(record(t)&&t.mode==='countdown'&&Number.isFinite(t.startedAt)&&t.startedAt>0&&Number.isFinite(t.endAt)&&Number.isInteger(t.duration)&&t.duration>=1&&t.duration<=1800&&t.endAt===t.startedAt+t.duration*1000&&Number.isInteger(t.week)&&t.week>=1&&t.week<=5&&['day1','day2','day3'].includes(t.day)&&Number.isInteger(t.exercise)&&t.exercise>=0&&t.exercise<4&&Number.isInteger(t.series)&&t.series>=0&&t.series<20)out.timer={mode:'countdown',startedAt:t.startedAt,endAt:t.endAt,duration:t.duration,week:t.week,day:t.day,exercise:t.exercise,series:t.series};
        return out;
    }
    function remaining(t,now=Date.now()) { return !t?0:t.mode==='countdown'?Math.min(t.duration,Math.max(0,Math.ceil((t.endAt-now)/1000))):t.mode==='running'?Math.max(0,Math.ceil((t.endAt-now)/1000)):t.mode==='done'?0:t.remaining; }
    function elapsed(t,now=Date.now()){return t?Math.min(31536000,Math.max(0,Math.floor((now-t.startedAt)/1000))):0;}
    const api={normalize,week,count,floor,hasWork,progress,program,resize,ui,remaining,elapsed,planned};
    root.RoafitWorkoutModel=api;
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
