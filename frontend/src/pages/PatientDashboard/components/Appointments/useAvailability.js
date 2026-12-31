import {useState,useEffect} from "react";
export function useAvailability(load,doctor,week){
  const [result,setResult]=useState(null);
  const [refresh,setRefresh]=useState(0);
  const key=[doctor,week,refresh].join("/");
  useEffect(()=>{
    if(!doctor)return;
    const controller=new AbortController();
    let timer,pending=false;
    async function poll(){
      clearTimeout(timer);
      if(document.hidden||pending||controller.signal.aborted)return;
      pending=true;
      try{
        const data=await load(controller.signal,doctor,week);
        if(!controller.signal.aborted)setResult({key,data});
      }catch{
        if(!controller.signal.aborted)setResult({key,stale:true});
      }finally{
        pending=false;
        if(!document.hidden&&!controller.signal.aborted)timer=setTimeout(poll,17000+Math.random()*6000);
      }
    }
    void poll();
    document.addEventListener("visibilitychange",poll);
    return ()=>{clearTimeout(timer);controller.abort();document.removeEventListener("visibilitychange",poll);};
  },[load,doctor,week,key]);
  return {slots:result?.key===key?result.data:null,stale:result?.key===key&&result.stale,
    refresh:()=>setRefresh(v=>v+1)};
}
