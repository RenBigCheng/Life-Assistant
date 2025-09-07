// Local storage wrapper with namespacing and JSON safety

function createAppStorage(){
  const NS = 'multi-helper';
  const safeParse = (text, fallback) => {
    try{ return JSON.parse(text); }catch{ return fallback; }
  };
  const getKey = (k) => `${NS}:${k}`;
  return {
    get(key, fallback=null){
      const raw = localStorage.getItem(getKey(key));
      if(raw === null || raw === undefined) return fallback;
      return safeParse(raw, fallback);
    },
    set(key, value){
      localStorage.setItem(getKey(key), JSON.stringify(value));
    },
    remove(key){ localStorage.removeItem(getKey(key)); },
  };
}


