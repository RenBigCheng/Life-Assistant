// Utility helpers

function pad2(n){ return String(n).padStart(2, '0'); }

function formatTime(date){
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function formatDate(date){
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = ['日','一','二','三','四','五','六'][date.getDay()];
  return `${y}年${m}月${d}日 周${w}`;
}

function createElement(tag, options={}){
  const el = document.createElement(tag);
  if(options.className){ el.className = options.className; }
  if(options.text){ el.textContent = options.text; }
  if(options.html){ el.innerHTML = options.html; }
  return el;
}

function clamp(num, min, max){ return Math.min(Math.max(num, min), max); }

// Simple WebAudio beep (no external file)
function playBeep({duration=800, frequency=880, type='sine', volume=0.2}={}){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = frequency; g.gain.value = volume;
    o.connect(g); g.connect(ctx.destination); o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, duration);
  }catch(err){ console.warn('Audio not available', err); }
}


