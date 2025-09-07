// Calculator module: basic + simple finance/engineering presets

const CalculatorModule = (() => {
  let mode = 'basic';

  function init(){
    document.querySelectorAll('.segmented .seg').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.mode; render();
      });
    });
    render();
  }

  function render(){
    const root = document.getElementById('calc-container');
    root.innerHTML = '';
    if(mode === 'basic') renderBasic(root);
    else if(mode === 'finance') renderFinance(root);
    else renderEngineer(root);
  }

  function renderBasic(root){
    const input = createElement('input'); input.placeholder = '输入表达式，如 (2+3)*5';
    const btn = createElement('button', { className:'primary', text:'计算' });
    const out = createElement('div');
    btn.addEventListener('click', () => {
      try{ out.textContent = String(Function(`"use strict";return (${input.value})`)()); }
      catch{ out.textContent = '表达式有误'; }
    });
    root.append(input, btn, out);
  }

  function renderFinance(root){
    // Compound interest: A = P*(1+r)^n
    const p = createElement('input'); p.type='number'; p.placeholder='本金 P';
    const r = createElement('input'); r.type='number'; r.placeholder='年化利率 r(%)';
    const n = createElement('input'); n.type='number'; n.placeholder='年数 n';
    const btn = createElement('button', { className:'primary', text:'计算本息和' });
    const out = createElement('div');
    btn.addEventListener('click', () => {
      const P = Number(p.value||0); const R = Number(r.value||0)/100; const N = Number(n.value||0);
      const A = P * Math.pow(1+R, N);
      out.textContent = `本息和：${A.toFixed(2)}`;
    });
    root.append(p,r,n,btn,out);
  }

  function renderEngineer(root){
    // Simple unit conversion m <-> cm
    const m = createElement('input'); m.type='number'; m.placeholder='米 m';
    const cm = createElement('input'); cm.type='number'; cm.placeholder='厘米 cm';
    const toCm = createElement('button', { className:'ghost', text:'m -> cm' });
    const toM = createElement('button', { className:'ghost', text:'cm -> m' });
    toCm.addEventListener('click', () => { cm.value = (Number(m.value||0)*100).toString(); });
    toM.addEventListener('click', () => { m.value = (Number(cm.value||0)/100).toString(); });
    root.append(m, cm, toCm, toM);
  }

  return { init };
})();


