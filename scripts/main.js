// Main app bootstrap: tabs, settings, and module init

document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupSettings();
  // Initialize modules
  window.AppStorage = createAppStorage();
  CalendarModule.init();
  ClockModule.init();
  CountdownModule.init();
  CalculatorModule.init();
  WeatherModule.init();
});

function setupTabs(){
  const tabs = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.panel');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      activateTab(tab, tabs, panels);
    });
    tab.addEventListener('keydown', (e) => {
      const idx = Array.from(tabs).indexOf(tab);
      if(e.key === 'ArrowRight'){ e.preventDefault(); const next = tabs[(idx+1)%tabs.length]; next.focus(); activateTab(next, tabs, panels); }
      if(e.key === 'ArrowLeft'){ e.preventDefault(); const prev = tabs[(idx-1+tabs.length)%tabs.length]; prev.focus(); activateTab(prev, tabs, panels); }
      if(e.key === 'Home'){ e.preventDefault(); const first = tabs[0]; first.focus(); activateTab(first, tabs, panels); }
      if(e.key === 'End'){ e.preventDefault(); const last = tabs[tabs.length-1]; last.focus(); activateTab(last, tabs, panels); }
    });
  });
}

function activateTab(tab, tabs, panels){
  tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected','false'); });
  panels.forEach(p => p.classList.remove('active'));
  tab.classList.add('active');
  tab.setAttribute('aria-selected','true');
  const target = document.querySelector(tab.dataset.target);
  if(target){ target.classList.add('active'); target.setAttribute('tabindex','-1'); target.focus({ preventScroll:true }); }
}

function setupSettings(){
  const dialog = document.getElementById('settings-dialog');
  const openBtn = document.getElementById('btn-settings');
  const themeSelect = document.getElementById('theme-select');
  const optHolidays = document.getElementById('opt-show-holidays');
  const optTerms = document.getElementById('opt-show-terms');
  const savedTheme = localStorage.getItem('app.theme') || 'auto';
  themeSelect.value = savedTheme;
  applyTheme(savedTheme);
  // load options
  optHolidays.checked = JSON.parse(localStorage.getItem('app.opt.holidays') || 'true');
  optTerms.checked = JSON.parse(localStorage.getItem('app.opt.terms') || 'true');

  openBtn.addEventListener('click', () => dialog.showModal());
  // export/import/reset
  document.getElementById('btn-export').addEventListener('click', onExport);
  document.getElementById('input-import').addEventListener('change', onImport);
  document.getElementById('btn-reset').addEventListener('click', onReset);
  dialog.addEventListener('close', () => {
    if(dialog.returnValue === 'confirm'){
      const theme = themeSelect.value;
      localStorage.setItem('app.theme', theme);
      applyTheme(theme);
      localStorage.setItem('app.opt.holidays', JSON.stringify(optHolidays.checked));
      localStorage.setItem('app.opt.terms', JSON.stringify(optTerms.checked));
      // re-render calendar instantly
      CalendarModule.render && CalendarModule.render();
    }
  });
}

function onExport(){
  const ns = 'multi-helper:';
  const data = {};
  for(let i=0;i<localStorage.length;i++){
    const k = localStorage.key(i);
    if(!k) continue; if(!k.startsWith(ns)) continue;
    data[k] = localStorage.getItem(k);
  }
  // also export app.* options
  ['app.theme','app.opt.holidays','app.opt.terms'].forEach(k=>{ const v=localStorage.getItem(k); if(v!==null) data[k]=v; });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='multi-helper-backup.json'; a.click();
  URL.revokeObjectURL(url);
}

async function onImport(ev){
  const file = ev.target.files?.[0]; if(!file) return;
  try{
    const text = await file.text();
    const obj = JSON.parse(text);
    Object.keys(obj).forEach(k => { localStorage.setItem(k, obj[k]); });
    alert('导入完成，将刷新页面应用设置');
    location.reload();
  }catch(err){ alert('导入失败：JSON 格式不正确'); }
}

function onReset(){
  if(!confirm('确定清空本站数据？此操作不可撤销。')) return;
  const ns = 'multi-helper:';
  const toRemove = [];
  for(let i=0;i<localStorage.length;i++){
    const k = localStorage.key(i); if(!k) continue;
    if(k.startsWith(ns) || k.startsWith('app.')) toRemove.push(k);
  }
  toRemove.forEach(k => localStorage.removeItem(k));
  alert('已清空数据，页面将刷新'); location.reload();
}

function applyTheme(theme){
  if(theme === 'auto'){
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}


