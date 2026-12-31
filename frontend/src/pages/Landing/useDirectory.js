import {useEffect,useState} from "react";
import {apiRequest} from "../../services/api";

export function useDirectory(home,{query,specialty,order}){
  const [result,setResult]=useState({});
  const [retry,setRetry]=useState(0);
  const key=JSON.stringify([query,specialty,order]);
  const [position,setPosition]=useState({});
  const page=position.key===key?position.page:1;
  useEffect(()=>{
    if(home)return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      const params=new URLSearchParams({q:query,specialty,order,page});
      try{
        const {data}=await apiRequest("/landing/directory?"+params,{signal:controller.signal});
        if(!controller.signal.aborted)setResult({...data,key,page});
      }catch{
        if(!controller.signal.aborted)setResult({key,page,error:true});
      }
    },query?300:0);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[key,page,query,specialty,order,retry,home]);
  const loading=!home&&(key!==result.key||page!==result.page);
  return {...result,page,loading,again:()=>setRetry(n=>n+1),move:page=>{
    setPosition({key,page});
    document.getElementById("doctors")?.scrollIntoView();
  }};
}
