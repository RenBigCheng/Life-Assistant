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
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const target = document.querySelector(tab.dataset.target);
      if(target){ target.classList.add('active'); }
    });
  });
}

function setupSettings(){
  const dialog = document.getElementById('settings-dialog');
  const openBtn = document.getElementById('btn-settings');
  const themeSelect = document.getElementById('theme-select');
  const savedTheme = localStorage.getItem('app.theme') || 'auto';
  themeSelect.value = savedTheme;
  applyTheme(savedTheme);

  openBtn.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => {
    if(dialog.returnValue === 'confirm'){
      const theme = themeSelect.value;
      localStorage.setItem('app.theme', theme);
      applyTheme(theme);
    }
  });
}

function applyTheme(theme){
  if(theme === 'auto'){
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}


