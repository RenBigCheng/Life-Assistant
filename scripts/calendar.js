// Calendar module: Gregorian calendar with memo per day, optional lunar placeholder

const CalendarModule = (() => {
  const gridEl = () => document.getElementById('calendar-grid');
  const monthLabel = () => document.getElementById('current-month');
  const memoDateEl = () => document.getElementById('memo-date');
  const memoTextEl = () => document.getElementById('memo-text');
  const toggleLunarBtn = () => document.getElementById('toggle-lunar');
  let current = new Date();
  let selectedDateStr = null; // yyyy-mm-dd
  let showLunar = false;

  function init(){
    document.getElementById('prev-month').addEventListener('click', () => { changeMonth(-1); });
    document.getElementById('next-month').addEventListener('click', () => { changeMonth(1); });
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
        if(memos[id]){
          const dot = createElement('div', { className:'l-date', text:'有备忘' });
          cell.appendChild(dot);
        }
        cell.addEventListener('click', () => selectDate(id));
        if(selectedDateStr === id){ cell.classList.add('selected'); }
      }
      gridEl().appendChild(cell);
    });
  }

  function selectDate(id){
    selectedDateStr = id;
    memoDateEl().textContent = id;
    memoTextEl().value = getMemos()[id] || '';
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


