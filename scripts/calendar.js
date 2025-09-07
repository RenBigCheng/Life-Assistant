// Calendar module: Gregorian calendar with memo per day, optional lunar placeholder

const CalendarModule = (() => {
  const gridEl = () => document.getElementById('calendar-grid');
  const monthLabel = () => document.getElementById('current-month');
  const memoDateEl = () => document.getElementById('memo-date');
  const memoTextEl = () => document.getElementById('memo-text');
  const toggleLunarBtn = () => document.getElementById('toggle-lunar');
  let current = new Date();
  let selectedDateStr = window.AppStorage?.get('calendar.selected', null) || null; // yyyy-mm-dd
  let showLunar = false;

  // Common solar (Gregorian) holidays keyed by MM-DD
  const SOLAR_HOLIDAYS = {
    '01-01': '元旦',
    '02-14': '情人节',
    '03-08': '妇女节',
    '03-12': '植树节',
    '04-01': '愚人节',
    '05-01': '劳动节',
    '05-04': '青年节',
    '06-01': '儿童节',
    '09-10': '教师节',
    '10-01': '国庆节',
    '12-24': '平安夜',
    '12-25': '圣诞节'
  };

  // Approximate 24 solar terms (Jieqi) by fixed month-day (note: actual date may shift by year)
  const SOLAR_TERMS = {
    '01-06':'小寒','01-20':'大寒','02-04':'立春','02-19':'雨水','03-06':'惊蛰','03-21':'春分',
    '04-05':'清明','04-20':'谷雨','05-06':'立夏','05-21':'小满','06-06':'芒种','06-21':'夏至',
    '07-07':'小暑','07-23':'大暑','08-08':'立秋','08-23':'处暑','09-08':'白露','09-23':'秋分',
    '10-08':'寒露','10-23':'霜降','11-07':'立冬','11-22':'小雪','12-07':'大雪','12-22':'冬至'
  };

  function init(){
    document.getElementById('prev-month').addEventListener('click', () => { changeMonth(-1); });
    document.getElementById('next-month').addEventListener('click', () => { changeMonth(1); });
    document.getElementById('go-today').addEventListener('click', () => { current = new Date(); render(); });
    toggleLunarBtn().addEventListener('click', () => {
      showLunar = !showLunar;
      toggleLunarBtn().setAttribute('aria-pressed', String(showLunar));
      toggleLunarBtn().textContent = showLunar ? '隐藏农历' : '显示农历';
      render();
    });
    memoTextEl().addEventListener('input', onMemoInput);
    render();
  }

  function changeMonth(diff){
    current.setMonth(current.getMonth() + diff);
    render();
  }

  function ymd(date){
    const y = date.getFullYear();
    const m = String(date.getMonth()+1).padStart(2,'0');
    const d = String(date.getDate()).padStart(2,'0');
    return `${y}-${m}-${d}`;
  }

  function getMemos(){ return window.AppStorage.get('calendar.memos', {}); }
  function setMemos(obj){ window.AppStorage.set('calendar.memos', obj); }

  function onMemoInput(){
    if(!selectedDateStr) return;
    const memos = getMemos();
    memos[selectedDateStr] = memoTextEl().value;
    setMemos(memos);
    window.AppStorage.set('calendar.selected', selectedDateStr);
  }

  function render(){
    const year = current.getFullYear();
    const month = current.getMonth();
    monthLabel().textContent = `${year} 年 ${month+1} 月`;
    const first = new Date(year, month, 1);
    const startDay = first.getDay();
    const daysInMonth = new Date(year, month+1, 0).getDate();
    const cells = [];
    for(let i=0;i<startDay;i++) cells.push(null);
    for(let d=1; d<=daysInMonth; d++) cells.push(new Date(year, month, d));
    gridEl().innerHTML = '';
    const memos = getMemos();
    const todayStr = ymd(new Date());
    const showHolidays = JSON.parse(localStorage.getItem('app.opt.holidays') || 'true');
    const showTerms = JSON.parse(localStorage.getItem('app.opt.terms') || 'true');
    cells.forEach(date => {
      const cell = createElement('div', { className:'cell' });
      if(date){
        const id = ymd(date);
        const g = createElement('div', { className:'g-date', text: String(date.getDate()) });
        cell.appendChild(g);
        if(showLunar){
          const l = createElement('div', { className:'l-date', text: getLunarPlaceholder(date) });
          cell.appendChild(l);
        }
        // Holiday badge (solar) + 24 solar terms (approx)
        const mmdd = id.slice(5);
        const holiday = SOLAR_HOLIDAYS[mmdd];
        const term = SOLAR_TERMS?.[mmdd];
        if(showHolidays && holiday){
          const badge = createElement('div', { className:'holiday-badge', text: holiday });
          badge.title = `公历节日：${holiday}`;
          cell.appendChild(badge);
        }
        if(showTerms && term){
          const tBadge = createElement('div', { className:'term-badge', text: term });
          tBadge.title = `二十四节气：${term}`;
          cell.appendChild(tBadge);
        }
        if(memos[id]){
          const dot = createElement('div', { className:'l-date', text:'有备忘' });
          cell.appendChild(dot);
        }
        cell.addEventListener('click', () => selectDate(id));
        if(selectedDateStr === id){ cell.classList.add('selected'); }
        if(id === todayStr){ cell.classList.add('today'); }
      }
      gridEl().appendChild(cell);
    });
  }

  function selectDate(id){
    selectedDateStr = id;
    memoDateEl().textContent = id;
    memoTextEl().value = getMemos()[id] || '';
    window.AppStorage.set('calendar.selected', id);
    // refresh selection state
    render();
  }

  // Placeholder lunar text; actual lunar conversion can be integrated later
  function getLunarPlaceholder(date){
    const day = date.getDate();
    const map10 = ['初','初','初','初','初','初','初','初','初','初','十','十','十','十','十','十','十','十','十','十','廿','廿','廿','廿','廿','廿','廿','廿','廿','廿','三'];
    const mapNum = ['零','一','二','三','四','五','六','七','八','九'];
    const tens = map10[day-1] || '';
    const ones = day%10===0? (day===10?'十': (day===20?'二十':'三十')) : mapNum[day%10];
    return day%10===0? ones : `${tens}${ones}`;
  }

  return { init };
})();


