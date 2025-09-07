// Weather module: Open-Meteo geocoding + 7-day forecast, with outfit advice

const WeatherModule = (() => {
  function init(){
    document.getElementById('fetch-weather').addEventListener('click', onFetch);
  }

  async function onFetch(){
    const city = document.getElementById('city-input').value.trim();
    if(!city) return;
    try{
      const geo = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`);
      if(!geo || !geo.results || !geo.results.length) throw new Error('未找到该城市');
      const { latitude, longitude, name, country } = geo.results[0];
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;
      const data = await fetchJson(url);
      renderToday(name, country, data);
      renderForecast(data);
    }catch(err){
      document.getElementById('weather-today').textContent = '查询失败，请稍后重试';
      console.error(err);
    }
  }

  async function fetchJson(url){
    const res = await fetch(url);
    if(!res.ok) throw new Error('network');
    return res.json();
  }

  function renderToday(name, country, data){
    const box = document.getElementById('weather-today');
    const cur = data.current_weather;
    const advice = getOutfitAdvice(cur.temperature, cur.windspeed);
    box.innerHTML = `
      <div>
        <div style="font-weight:700;font-size:18px;">${name} · ${country||''}</div>
        <div style="color:var(--subtext)">${new Date(cur.time).toLocaleString()}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:40px;font-weight:800">${Math.round(cur.temperature)}°C</div>
        <div>${weatherIcon(cur.weathercode)} ${weatherText(cur.weathercode)}</div>
        <div style="color:var(--subtext)">风速 ${cur.windspeed} km/h</div>
      </div>
      <div style="grid-column:1 / -1; border-top:1px solid var(--border); padding-top:8px;">穿搭建议：${advice}</div>
    `;
  }

  function renderForecast(data){
    const box = document.getElementById('weather-forecast');
    const d = data.daily;
    box.innerHTML = '';
    for(let i=0; i<d.time.length; i++){
      const day = createElement('div', { className:'day' });
      const date = new Date(d.time[i]);
      day.innerHTML = `
        <div>${date.getMonth()+1}/${date.getDate()}</div>
        <div style="font-size:22px">${weatherIcon(d.weathercode[i])}</div>
        <div>${weatherText(d.weathercode[i])}</div>
        <div>${Math.round(d.temperature_2m_min[i])}° ~ ${Math.round(d.temperature_2m_max[i])}°</div>
      `;
      box.appendChild(day);
    }
  }

  function getOutfitAdvice(t, wind){
    if(t >= 28) return '清凉短袖短裤，注意防晒与补水';
    if(t >= 22) return '短袖+长裤，体感舒适';
    if(t >= 16) return '薄外套/卫衣，早晚微凉';
    if(t >= 10) return '针织衫/风衣，注意保暖';
    if(t >= 0)  return '厚外套/羽绒，围巾手套更佳';
    return '严寒天气，注意分层与头部保暖';
  }

  function weatherIcon(code){
    // Minimal SVG icons inline by code group
    const sun = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>';
    const cloud = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 17h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2" stroke="currentColor" stroke-width="2"/></svg>';
    const rain = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 17h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2" stroke="currentColor" stroke-width="2"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2" stroke="currentColor" stroke-width="2"/></svg>';
    const snow = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2v20M4 6l16 12M4 18L20 6" stroke="currentColor" stroke-width="2"/></svg>';
    if(code===0) return sun; // clear
    if([1,2].includes(code)) return cloud; // few clouds
    if([3,45,48,51,53,55,61,63,65].includes(code)) return rain; // cloudy/rain
    if([71,73,75,77,85,86].includes(code)) return snow; // snow
    return cloud;
  }

  function weatherText(code){
    const map = {
      0:'晴',1:'多云',2:'晴间多云',3:'阴',45:'雾',48:'雾',51:'小雨',53:'中雨',55:'大雨',61:'小雨',63:'中雨',65:'大雨',71:'小雪',73:'中雪',75:'大雪',77:'雪',85:'阵雪',86:'阵雪'
    };
    return map[code] || '多云/不稳定';
  }

  return { init };
})();


