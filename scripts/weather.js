// Weather module: Open-Meteo geocoding + 7-day forecast, with outfit advice

const WeatherModule = (() => {
  const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
  let isFetching = false;

  function init(){
    document.getElementById('fetch-weather').addEventListener('click', onFetch);
    const locateBtn = document.getElementById('btn-locate');
    if(locateBtn){ locateBtn.addEventListener('click', onLocate); }
    const last = localStorage.getItem('weather.lastCity');
    if(last){ document.getElementById('city-input').value = last; }
  }

  async function onFetch(){
    const city = document.getElementById('city-input').value.trim();
    if(!city) return;
    if(isFetching) return;
    try{
      setLoading(true);
      isFetching = true;
      const { latitude, longitude, name, country } = await getGeoCached(city);
      const data = await getForecastCached(latitude, longitude);
      renderToday(name, country, data);
      renderForecast(data);
      localStorage.setItem('weather.lastCity', city);
    }catch(err){
      document.getElementById('weather-today').textContent = '查询失败，请稍后重试';
      console.error(err);
    }finally{
      isFetching = false;
      setLoading(false);
    }
  }

  async function onLocate(){
    if(!navigator.geolocation){ alert('此浏览器不支持定位'); return; }
    if(isFetching) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try{
        setLoading(true); isFetching = true;
        const { latitude, longitude } = pos.coords;
        const rev = await fetchJson(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=zh&format=json`);
        const place = rev && rev.results && rev.results[0];
        const name = place?.name || '当前位置';
        const country = place?.country || '';
        const data = await getForecastCached(latitude, longitude);
        document.getElementById('city-input').value = name;
        renderToday(name, country, data);
        renderForecast(data);
        localStorage.setItem('weather.lastCity', name);
      }catch(err){ document.getElementById('weather-today').textContent = '定位失败'; console.error(err); }
      finally{ isFetching = false; setLoading(false); }
    }, () => { alert('定位失败，请检查权限'); });
  }

  async function fetchJson(url){
    const res = await fetch(url);
    if(!res.ok) throw new Error('network');
    return res.json();
  }

  // ---- Caching helpers ----
  function getNow(){ return Date.now(); }
  function getCache(key){
    const raw = localStorage.getItem(key);
    if(!raw) return null;
    try{ return JSON.parse(raw); }catch{ return null; }
  }
  function setCache(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

  async function getGeoCached(city){
    const key = `weather.geo:${city.toLowerCase()}`;
    const hit = getCache(key);
    if(hit && (getNow() - hit.ts) < CACHE_TTL_MS){ return hit.value; }
    const geo = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`);
    if(!geo || !geo.results || !geo.results.length) throw new Error('未找到该城市');
    const value = geo.results[0];
    setCache(key, { ts: getNow(), value });
    return value;
  }

  async function getForecastCached(lat, lon){
    const key = `weather.fc:${lat.toFixed(2)},${lon.toFixed(2)}`; // coarse key to提升命中
    const hit = getCache(key);
    if(hit && (getNow() - hit.ts) < CACHE_TTL_MS){ return hit.value; }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max&timezone=auto&forecast_days=7`;
    const data = await fetchJson(url);
    setCache(key, { ts: getNow(), value: data });
    return data;
  }

  function setLoading(loading){
    const btn = document.getElementById('fetch-weather');
    btn.disabled = loading;
    btn.textContent = loading ? '查询中…' : '查询';
    if(loading){ document.getElementById('weather-today').textContent = '加载中…'; document.getElementById('weather-forecast').innerHTML=''; }
  }

  function renderToday(name, country, data){
    const box = document.getElementById('weather-today');
    const cur = data.current_weather;
    const advice = getOutfitAdvice(cur.temperature, cur.windspeed, data?.daily?.precipitation_probability_max?.[0] ?? 0);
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
      const pop = d.precipitation_probability_max?.[i] ?? '-';
      const wmax = d.windspeed_10m_max?.[i] ?? '-';
      day.innerHTML = `
        <div>${date.getMonth()+1}/${date.getDate()}</div>
        <div style="font-size:22px">${weatherIcon(d.weathercode[i])}</div>
        <div>${weatherText(d.weathercode[i])}</div>
        <div>${Math.round(d.temperature_2m_min[i])}° ~ ${Math.round(d.temperature_2m_max[i])}°</div>
        <div style="display:flex;justify-content:center;gap:10px;color:var(--subtext)">
          <span title="降水概率">${umbrellaIcon()} ${pop === '-' ? '-' : pop + '%'}</span>
          <span title="最大风速">${windIcon()} ${wmax === '-' ? '-' : Math.round(wmax)+' km/h'}</span>
        </div>
      `;
      box.appendChild(day);
    }
  }

  function getOutfitAdvice(t, wind, pop){
    // base by temperature
    let base = '';
    if(t >= 30) base = '清凉短袖短裤，防晒+补水';
    else if(t >= 24) base = '短袖+长裤，通风为主';
    else if(t >= 18) base = '薄外套/卫衣，早晚加层';
    else if(t >= 12) base = '针织衫/风衣，注意保暖';
    else if(t >= 5)  base = '厚外套/羽绒轻薄款';
    else base = '厚羽绒+内层保暖，帽手套齐全';
    // adjust by wind
    if(wind >= 25) base += '；风大，建议防风外套';
    else if(wind >= 15) base += '；有风，备轻薄外套';
    // adjust by precipitation probability
    if((pop ?? 0) >= 60) base += '；高概率降水，带伞/防水鞋';
    else if((pop ?? 0) >= 30) base += '；可能降水，备折叠伞';
    return base;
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

  function umbrellaIcon(){
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3c-4.4 0-8 3.6-8 8h16c0-4.4-3.6-8-8-8Z" stroke="currentColor" stroke-width="2"/><path d="M12 11v6a3 3 0 0 0 6 0" stroke="currentColor" stroke-width="2"/></svg>';
  }
  function windIcon(){
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 8h10a3 3 0 1 0-3-3" stroke="currentColor" stroke-width="2"/><path d="M3 14h14a3 3 0 1 1-3 3" stroke="currentColor" stroke-width="2"/></svg>';
  }

  function weatherText(code){
    const map = {
      0:'晴',1:'多云',2:'晴间多云',3:'阴',45:'雾',48:'雾',51:'小雨',53:'中雨',55:'大雨',61:'小雨',63:'中雨',65:'大雨',71:'小雪',73:'中雪',75:'大雪',77:'雪',85:'阵雪',86:'阵雪'
    };
    return map[code] || '多云/不稳定';
  }

  return { init };
})();


