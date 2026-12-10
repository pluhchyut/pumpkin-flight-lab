import { simulate } from './physics.js';
self.onmessage=({data})=>{
  const {id,kind,parameters}=data;
  try {
    if(kind==='compare') {
      const results=[];
      for(const counterweight of [90,180,270,360,450,540,630,720]) {
        try {const r=simulate({...parameters,counterweight,timing:0},{compact:true});results.push({counterweight,range:r.range,speed:r.speed});}
        catch(error){results.push({counterweight,error:error.message});}
      }
      self.postMessage({id,kind,results});
    } else self.postMessage({id,kind,result:simulate(parameters)});
  }catch(error){self.postMessage({id,kind,error:error.message});}
};
