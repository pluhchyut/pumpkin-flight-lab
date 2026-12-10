import { DEFAULTS, FT } from './physics.js';
import { ThrowingField } from './sim-scene.js';
const $=s=>document.querySelector(s);
let field,worker,result=null,playing=false,time=0,requestId=0,compareId=0,timer,history=[],shot=0,logged=false;
const parameters={...DEFAULTS};

function phase(text){if($('#phase').textContent!==text)$('#phase').textContent=text;}
function updateLabels(){
  $('#pumpkin-out').value=`${parameters.pumpkin} lb`;$('#counterweight-out').value=`${parameters.counterweight} lb`;
  $('#sling-out').value=`${parameters.sling.toFixed(2).replace(/0$/,'')} ft`;$('#plate-count').textContent=`${parameters.counterweight/45} × 45 lb plates`;
  $('#timing-out').value=parameters.timing===0?'Auto best':`${parameters.timing>0?'+':''}${parameters.timing} ms`;
  $('#wind-out').value=`${parameters.wind>0?'+':''}${parameters.wind} mph`;
}
function button(){ $('#launch').innerHTML=playing?'Ⅱ &nbsp; Pause':time>0 && result && time<result.totalTime?'▶ &nbsp; Resume':time>0?'↺ &nbsp; Launch again':'↗ &nbsp; Launch pumpkin'; }
function renderTime(){
  if(!result)return;
  field.setTime(time);$('#time').textContent=`${time.toFixed(2)} s`;$('#scrub').value=String(time/result.totalTime);
  if(time===0)phase('Ready to launch');
  else if(time<result.liftTime)phase('Trough');
  else if(time<result.release.t)phase('Sling accelerating');
  else if(time<result.totalTime)phase(result.postStop && time>=result.postStop.t?'Flight · mechanism stopped at contact':'In flight');
  else phase(`Landed · ${(result.range/FT).toFixed(1)} ft downrange`);
  window.__pumpkinLab={parameters:{...parameters},ready:true,playing,time,rangeFt:result.range/FT,release:result.release,energyError:result.energyError,state:field.current,shots:history.length};
}
function metrics(r){
  for(const [id,value] of Object.entries({range:r?(r.range/FT).toFixed(1):'—','release-speed':r?(r.speed/.44704).toFixed(1):'—',apex:r?(r.apex/FT).toFixed(1):'—','flight-time':r?r.flightTime.toFixed(2):'—'}))$(`#${id}`).textContent=value;
  $('#release-angle').textContent=r?`${r.angle.toFixed(1)}° above horizontal`:'— release angle';
}
function failure(message){
  result=null;playing=false;field?.clearResult();metrics(null);$('#launch').disabled=true;$('#scrub').disabled=true;$('#error').textContent=message;$('#error').hidden=false;phase('Adjust the setup');
  window.__pumpkinLab={ready:false,error:message};button();
}
function calculate(){
  requestId++;compareId++;clearTimeout(timer);playing=false;time=0;result=null;logged=false;metrics(null);field?.clearResult();
  $('#error').hidden=true;$('#launch').disabled=true;$('#scrub').disabled=true;$('#time').textContent='0.00 s';$('#scrub').value='0';$('#duration').textContent='—';phase('Calculating…');
  $('#comparison').hidden=true;$('#compare').disabled=false;$('#compare').innerHTML='Compare counterweights <span>↗</span>';button();
  window.__pumpkinLab={ready:false,parameters:{...parameters}};
  const id=requestId;timer=setTimeout(()=>worker.postMessage({id,kind:'simulate',parameters:{...parameters}}),100);
}
function setParameters(){
  const form=$('#settings');
  if(!form.checkValidity()){requestId++;compareId++;clearTimeout(timer);$('#comparison').hidden=true;failure('Enter values within the ranges shown in the geometry controls.');return;}
  for(const key of Object.keys(parameters)) {const input=$(`#${key}`);parameters[key]=input.type==='checkbox'?input.checked:Number(input.value);}
  updateLabels();calculate();
}
function logThrow(){
  if(logged || !result)return;logged=true;shot++;
  history.unshift({shot,pumpkin:parameters.pumpkin,counterweight:parameters.counterweight,range:result.range/FT});history=history.slice(0,10);renderHistory();
}
function renderHistory(){
  const body=$('#history');body.replaceChildren();$('#shot-count').textContent=`${history.length} / 10`;
  if(!history.length){const row=body.insertRow();row.className='empty';const cell=row.insertCell();cell.colSpan=4;cell.textContent='No launches.';return;}
  for(const item of history){const row=body.insertRow();for(const value of [String(item.shot).padStart(2,'0'),`${item.pumpkin} lb`,`${item.counterweight} lb`,`${item.range.toFixed(1)} ft`])row.insertCell().textContent=value;}
}
function comparison(results){
  const box=$('#comparison-results');box.replaceChildren();const max=Math.max(1,...results.map(r=>r.range||0));
  for(const r of results){
    const row=document.createElement('div');row.className=`comparison-row${r.counterweight===parameters.counterweight?' current':''}`;
    const label=document.createElement('span');label.textContent=`${r.counterweight} lb`;row.append(label);
    if(r.error){const error=document.createElement('span');error.className='row-error';error.textContent='No valid forward release';error.title=r.error;row.append(error);}
    else{const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('span');fill.style.width=`${r.range/max*100}%`;bar.append(fill);const value=document.createElement('span');value.className='value';value.textContent=`${(r.range/FT).toFixed(1)} ft`;row.append(bar,value);}
    box.append(row);
  }
  $('#comparison').hidden=false;$('#comparison').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
}
try {
  field=new ThrowingField($('#viewer'));
  worker=new Worker(new URL('./sim-worker.js',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{
    if(data.kind==='compare'){
      if(data.id!==compareId)return;$('#compare').disabled=false;$('#compare').innerHTML='Compare counterweights <span>↗</span>';
      if(data.error){$('#comparison-results').textContent=data.error;$('#comparison').hidden=false;}else comparison(data.results);return;
    }
    if(data.id!==requestId)return;
    if(data.error){failure(data.error);return;}
    result=data.result;time=0;field.setResult(result);metrics(result);$('#launch').disabled=false;$('#scrub').disabled=false;
    $('#duration').textContent=`${result.totalTime.toFixed(2)} s`;
    $('#diagnostics').textContent=`Arm mass: ${result.armMass.toFixed(1)} lb. Mechanical energy drift before release: ${(result.energyError*100).toExponential(1)}%. Motion is integrated every 1.5 ms. The sling is hidden after release; the arm and weight continue until first modeled floor contact.`;
    renderTime();button();
  };
  worker.onerror=()=>failure('The physics worker could not load. Refresh the page to retry.');
  $('#settings').addEventListener('input',setParameters);$('#settings').addEventListener('submit',e=>e.preventDefault());
  $('#defaults').addEventListener('click',()=>{Object.assign(parameters,DEFAULTS);for(const[key,value]of Object.entries(parameters)){const input=$(`#${key}`);if(input.type==='checkbox')input.checked=value;else input.value=value;}updateLabels();calculate();});
  $('#launch').addEventListener('click',()=>{
    if(!result)return;
    if(time>=result.totalTime){time=0;logged=false;}
    playing=!playing;if(playing && time===0)logThrow();button();renderTime();
  });
  $('#reset').addEventListener('click',()=>{playing=false;time=0;logged=false;renderTime();button();});
  $('#scrub').addEventListener('input',e=>{if(!result)return;playing=false;time=Number(e.target.value)*result.totalTime;renderTime();button();});
  $('#trajectory').addEventListener('change',e=>{field.showPath=e.target.checked;renderTime();});
  for(const btn of document.querySelectorAll('[data-camera]'))btn.addEventListener('click',()=>{field.setCamera(btn.dataset.camera);document.querySelectorAll('[data-camera]').forEach(b=>{const active=b===btn;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});});
  $('#clear-log').addEventListener('click',()=>{history=[];shot=0;renderHistory();});
  $('#compare').addEventListener('click',()=>{if(!$('#settings').reportValidity())return;compareId++;$('#compare').disabled=true;$('#compare').textContent='Comparing 8 counterweights…';worker.postMessage({id:compareId,kind:'compare',parameters:{...parameters}});});
  $('#close-comparison').addEventListener('click',()=>{$('#comparison').hidden=true;});
  let previous=performance.now();
  field.renderer.setAnimationLoop(now=>{
    const dt=Math.min(.05,(now-previous)/1000);previous=now;
    if(playing && result){time=Math.min(result.totalTime,time+dt*Number($('#speed').value));if(time>=result.totalTime){playing=false;button();}renderTime();}
    field.render();
  });
  document.addEventListener('visibilitychange',()=>{previous=performance.now();});
  updateLabels();calculate();
}catch(error){failure(`Unable to start the 3D view: ${error.message}. This simulator needs a browser with WebGL enabled.`);}
