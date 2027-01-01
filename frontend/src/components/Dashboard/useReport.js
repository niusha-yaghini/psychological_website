import {useState,useEffect,useContext} from "react";
import {PanelPages} from "../../services/panelPages";
import {protectedRequest} from "../../services/auth.service";

export function useReport(options){
  const pages=useContext(PanelPages);
  const [cache,setCache]=useState(null);
  const [retry,setRetry]=useState(0);
  const [paging,setPaging]=useState(null);
  const user=pages?.user;
  const key=JSON.stringify([user,pages?.data.version,options]);
  const before=paging?.key===key?paging.before:undefined;
  const body=JSON.stringify({...options,before});
  useEffect(()=>{
    if(!user)return;
    const controller=new AbortController();
    protectedRequest(user,"workspace/report",{method:"POST",body,signal:controller.signal})
      .then(({data})=>{
        if(controller.signal.aborted)return;
        setCache(prev=>({key,body,...data,items:before&&prev?.key===key?[...prev.items,...data.items]:data.items}));
      })
      .catch(error=>{
        if(!controller.signal.aborted)setCache(prev=>({...(prev?.key===key?prev:{}),key,body,error:error.message}));
      });
    return ()=>controller.abort();
  },[user,body,key,before,retry]);
  if(!user)return null;
  const result=cache?.key===key?cache:null;
  return {...result,loading:result?.body!==body,retry:()=>{setCache(null);setPaging(null);setRetry(n=>n+1);},
    more:()=>setPaging({key,before:result.next})};
}
