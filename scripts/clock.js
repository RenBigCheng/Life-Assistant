// Clock module: local clock, world time list, alarms with beep

const ClockModule = (() => {
  let timer = null;

  function init(){
    document.getElementById('add-world').addEventListener('click', onAddWorld);
    const addPreset = document.getElementById('add-world-preset');
    if(addPreset){ addPreset.addEventListener('click', onAddWorldPreset); }
    document.getElementById('add-alarm').addEventListener('click', onAddAlarm);
    renderWorldList();
    renderAlarms();
    if(timer) clearInterval(timer);
    timer = setInterval(tick, 1000);
    tick();
  }

  function tick(){
    const now = new Date();
    document.getElementById('local-time').textContent = formatTime(now);
    document.getElementById('local-date').textContent = formatDate(now);
    updateWorldTimes(now);
    checkAlarms(now);
  }

  // World time simple model: store label and offset (hours) relative to UTC
  function getWorld(){ return AppStorage.get('clock.world', []); }
  function setWorld(list){ AppStorage.set('clock.world', list); }

  function parseWorldInput(text){
    const t = text.trim();
    // Accept formats: "UTC+9", "UTC-4", "城市 (UTC+9)" 或 "City (UTC+9)"
    const m = /^UTC([+-]?\d{1,2})$/i.exec(t);
    if(m){ return { label: `UTC${m[1]}`, offset: Number(m[1]) }; }
    const m2 = /^(.*?)\s*[\(（]\s*UTC\s*([+-]?\d{1,2})\s*[\)）]\s*$/i.exec(t);
    if(m2){
      const label = m2[1].trim() || `UTC${m2[2]}`;
      return { label, offset: Number(m2[2]) };
    }
    // Fallback: ask for offset
    const offsetStr = prompt('请输入该城市相对UTC的小时偏移（如 +8 或 -4）：', '+8');
    const off = Number(offsetStr);
    if(Number.isFinite(off)) return { label: t, offset: off };
    return null;
  }

  function onAddWorld(){
    const input = document.getElementById('world-city');
    const parsed = parseWorldInput(input.value);
    if(!parsed) return;
    const list = getWorld();
    list.push(parsed);
    setWorld(list);
    input.value='';
    renderWorldList();
  }

  function onAddWorldPreset(){
    const sel = document.getElementById('world-preset');
    const val = sel.value; if(!val) return;
    const [label, off] = val.split('|');
    const list = getWorld(); list.push({ label, offset: Number(off) }); setWorld(list); renderWorldList();
    sel.value = '';
  }

  function updateWorldTimes(now){
    const list = getWorld();
    const ul = document.getElementById('world-list');
    ul.querySelectorAll('li .right').forEach((el, idx) => {
      const item = list[idx];
      if(!item) return;
      const utc = now.getTime() + now.getTimezoneOffset()*60000; // ms in UTC
      const ms = utc + item.offset*3600000;
      el.textContent = formatTime(new Date(ms));
    });
  }

  function renderWorldList(){
    const ul = document.getElementById('world-list');
    const list = getWorld();
    ul.innerHTML='';
    list.forEach((item, idx) => {
      const li = createElement('li');
      const left = createElement('div', { className:'left', text: item.label });
      const right = createElement('div', { className:'right', text: '--:--:--' });
      const del = createElement('button', { className:'ghost', text:'移除' });
      del.addEventListener('click', () => {
        const arr = getWorld(); arr.splice(idx,1); setWorld(arr); renderWorldList();
      });
      li.append(left, right, del);
      ul.appendChild(li);
    });
  }

  // Alarms
  function getAlarms(){ return AppStorage.get('clock.alarms', []); }
  function setAlarms(list){ AppStorage.set('clock.alarms', list); }

  function onAddAlarm(){
    const t = document.getElementById('alarm-time').value;
    const text = document.getElementById('alarm-text').value.trim() || '提醒';
    const repeat = (document.getElementById('alarm-repeat')?.value) || 'once';
    if(!t) return;
    const list = getAlarms();
    list.push({ time: t, text, repeat, enabled: true, lastFired: null });
    setAlarms(list);
    renderAlarms();
  }

  function renderAlarms(){
    const ul = document.getElementById('alarm-list');
    const list = getAlarms();
    ul.innerHTML='';
    list.forEach((a, idx) => {
      const li = createElement('li');
      const repeatText = a.repeat==='daily'?'每天':(a.repeat==='weekdays'?'工作日':'一次');
      const left = createElement('div', { text: `${a.time} · ${a.text} · ${repeatText}` });
      const toggle = createElement('button', { className:'ghost', text: a.enabled?'禁用':'启用' });
      toggle.addEventListener('click', () => { const arr=getAlarms(); arr[idx].enabled=!arr[idx].enabled; setAlarms(arr); renderAlarms(); });
      const del = createElement('button', { className:'ghost', text:'删除' });
      del.addEventListener('click', () => { const arr=getAlarms(); arr.splice(idx,1); setAlarms(arr); renderAlarms(); });
      li.append(left, toggle, del); ul.appendChild(li);
    });
  }

  function checkAlarms(now){
    const hh = pad2(now.getHours()); const mm = pad2(now.getMinutes()); const ss = pad2(now.getSeconds());
    const cur = `${hh}:${mm}`; // fire at the minute
    if(ss !== '00') return;
    const list = getAlarms();
    const weekday = now.getDay(); // 0 Sun - 6 Sat
    let changed = false;
    list.forEach(a => {
      if(!a.enabled) return;
      if(a.time !== cur) return;
      if(a.repeat === 'weekdays' && (weekday===0 || weekday===6)) return;
      // prevent duplicate fire after refresh in same minute
      const stamp = `${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()} ${cur}`;
      if(a.lastFired === stamp) return;
      try{ playBeep({ duration: 1200, frequency: 660, type:'square' }); }catch{}
      alert(`提醒：${a.text}`);
      a.lastFired = stamp; changed = true;
      if(a.repeat === 'once') a.enabled = false;
    });
    if(changed) setAlarms(list);
  }

  return { init };
})();


