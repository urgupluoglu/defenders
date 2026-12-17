const gameURL='https://defenders-briar-glen.pages.dev/'
function report(data){return fetch('/report',{method:'POST',credentials:'omit',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})}
function ask(){surveyForm.reset();reportStatus.textContent='';sendReport.disabled=false;survey.showModal()}
document.querySelectorAll('.feedback').forEach(b=>b.onclick=ask)
dismiss.onclick=()=>survey.close()
surveyForm.onsubmit=async e=>{
 e.preventDefault();sendReport.disabled=true
 try{
  const result=await report({kind:'feedback',...Object.fromEntries(new FormData(surveyForm))})
  if(result.status!==204)throw Error()
  reportStatus.textContent='Thanks for playing and sharing your feedback!'
 }catch{reportStatus.textContent='Could not send feedback. Please try again later.';sendReport.disabled=false}
}
copyLink.onclick=async()=>{try{await navigator.clipboard.writeText(gameURL);copyStatus.textContent='Game link copied.'}catch{copyStatus.textContent=gameURL}}
function fallback(text){portable.hidden=false;if(text)deviceMessage.textContent=text}
async function boot(){
 if(innerWidth<740||innerHeight<480)return fallback()
 if(!window.DecompressionStream||!document.createElement('canvas').getContext('webgl2'))return fallback('Open this link in a current desktop browser with WebGL 2 enabled.')
 for(const url of ['babylon.js','assets.js','game.js'])await new Promise((ok,fail)=>{let s=document.createElement('script');s.src=url;s.onload=ok;s.onerror=fail;document.body.appendChild(s)})
}
boot().catch(()=>fallback('The game could not load. Refresh or open the link in your browser.'))

