// Countdown module: work shift configuration and live time-to-off display

const CountdownModule = (() => {
  let timer = null;

  function init(){
    const cfg = getShift();
    document.getElementById('work-start').value = cfg.start || '09:00';
    document.getElementById('work-end').value = cfg.end || '18:00';
    document.getElementById('save-shift').addEventListener('click', onSave);
    if(timer) clearInterval(timer);
    timer = setInterval(tick, 1000); tick();
  }

  function getShift(){ return AppStorage.get('countdown.shift', { start:'09:00', end:'18:00' }); }
  function setShift(obj){ AppStorage.set('countdown.shift', obj); }

  function onSave(){
    const start = document.getElementById('work-start').value;
    const end = document.getElementById('work-end').value;
    setShift({ start, end });
    tick();
  }

  function tick(){
    const { start, end } = getShift();
    const now = new Date();
    const todayStart = parseTodayTime(start);
    const todayEnd = parseTodayTime(end);
    let target = todayEnd;
    let label = '距离下班';
    if(now > todayEnd){
      label = '已下班，距离明天上班';
      target = new Date(todayStart.getTime() + 24*3600*1000);
    }else if(now < todayStart){
      label = '距离上班';
      target = todayStart;
    }
    const diff = Math.max(0, target - now);
    const h = Math.floor(diff/3600000);
    const m = Math.floor((diff%3600000)/60000);
    const s = Math.floor((diff%60000)/1000);
    document.getElementById('time-to-off').textContent = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    document.getElementById('countdown-detail').textContent = label;
  }

  function parseTodayTime(hhmm){
    const [hh, mm] = hhmm.split(':').map(Number);
    const d = new Date(); d.setHours(hh, mm, 0, 0); return d;
  }

  return { init };
})();


