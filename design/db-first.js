(()=>{
  function isolated(native){
    const prefix='dogam-preview-3:',mem=new Map()
    let disk;try{disk=window[native]}catch{}
    const keys=()=>Array.from(new Set([...Object.keys(disk||{}),...mem.keys()])).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))
    return {get length(){return keys().length},key:i=>keys()[i]??null,clear(){keys().forEach(k=>this.removeItem(k))},
      getItem(k){try{return mem.get(prefix+k)??disk?.getItem(prefix+k)??null}catch{return null}},
      setItem(k,v){try{if(disk){disk.setItem(prefix+k,v);return}}catch{}mem.set(prefix+k,String(v))},
      removeItem(k){mem.delete(prefix+k);try{disk?.removeItem(prefix+k)}catch{}}}
  }
  window.__previewStore=isolated('localStorage')
  window.__previewSession=isolated('sessionStorage')
  const p=new URL(location.href),v=p.searchParams.get('v')||__previewStore.getItem('version')
  window.dbVersion=x=>{let s=['a','b','c','d','e'].includes(x)?x:'a';__previewStore.setItem('version',s)
   document.documentElement.dataset.look=s;document.documentElement.dataset.theme=s==='b'?'dark':'light'}
  dbVersion(v)
  document.documentElement.dataset.route=(location.pathname.split('/').pop()||'index.html').replace('.html','')
  document.addEventListener('error',e=>{const img=e.target;if(img.tagName!=='IMG'||img.dataset.dbFallback)return
   const m=img.src.match(/\/design\/((?:dragon|assets|cave_skin|boss|effects|tem)\/[^?#]+)/)
   if(m){img.dataset.dbFallback='1';img.src='https://raw.githubusercontent.com/yejoo0519/dogam/c38ffd4fd6dae4763c1397a2c810096003d349df/'+m[1]}},true)
})();
