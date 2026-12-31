import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const common = ["dashboard","appointments","sessions","messages","profile","settings"];
const views = ["book","confirmed","completed","unread","read","all"];
const drafts = new Set();
export const leaveDraft = () => !drafts.size || window.confirm("تغییرات ذخیره نشده‌اند. بدون ذخیره خارج می‌شوید؟");

export function useDraft(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const marker = Symbol();
    drafts.add(marker);
    const warn = e => { e.preventDefault(); e.returnValue = ""; };
    const index=history.state?.idx;
    const back = e => {
      const delta=index-e.state?.idx;
      if (!delta) return;
      if (leaveDraft()) return;
      e.stopImmediatePropagation();
      history.go(delta);
    };
    window.addEventListener("beforeunload",warn);
    window.addEventListener("popstate",back,true);
    return () => {
      drafts.delete(marker);
      window.removeEventListener("beforeunload",warn);
      window.removeEventListener("popstate",back,true);
    };
  },[dirty]);
}

export function usePanel(doctor) {
  const {search,state,pathname} = useLocation();
  const go = useNavigate();
  const tabs = common.concat(doctor ? ["patients","calendar","financial","exercises"] : ["payments","exercise"]);
  const params = new URLSearchParams(search);
  const tab = params.get("tab") || state?.tab;
  const view = params.get("view");
  const activeTab = tabs.includes(tab) ? tab : "dashboard";
  const setActiveTab = (next,detail) => {
    if (!tabs.includes(next) || !leaveDraft()) return;
    const query = new URLSearchParams({tab:next});
    if (!doctor && views.includes(detail)) query.set("view",detail);
    go({pathname,search:query.toString()},{state:doctor && Number.isInteger(detail) ? {appointmentId:detail} : null});
    window.scrollTo({top:0,behavior:"instant"});
  };
  return {activeTab,setActiveTab,initialView:views.includes(view)?view:undefined,
    appointmentId:doctor ? state?.appointmentId : undefined};
}

export function useFilter(key, choices, initial, reset=[]) {
  const {search,state} = useLocation();
  const go = useNavigate();
  const query = new URLSearchParams(search);
  const value = query.get(key);
  const current = choices.includes(value) ? value : initial;
  return [current, next => {
    if (!choices.includes(next) || next === current || !leaveDraft()) return;
    for (const field of reset) query.delete(field);
    query.set(key,next);
    if (state?.tab && !query.has("tab")) query.set("tab",state.tab);
    go({search:query.toString()},{state});
  }];
}

export function usePageNumber(key,initial,min,max) {
  const {search,state}=useLocation();
  const go=useNavigate();
  const params=new URLSearchParams(search);
  const parsed=Number(params.get(key) ?? initial);
  const value=Number.isInteger(parsed) && parsed>=min && parsed<=max ? parsed : initial;
  return [value,update=>{
    const next=typeof update==="function"?update(value):update;
    if (next===value || next<min || next>max || !leaveDraft()) return;
    params.set(key,String(next));
    if(state?.tab && !params.has("tab")) params.set("tab",state.tab);
    go({search:params.toString()},{state});
  }];
}

// Store only a random handle in browser history. Identifiers live in this mounted list.
export function useDetail() {
  const {state,search} = useLocation();
  const go = useNavigate();
  const records = useRef(new Map());
  return [records.current.get(state?.detail), id => {
    if (!leaveDraft()) return false;
    if (id == null) go(-1);
    else {
      const detail = crypto.randomUUID();
      records.current.set(detail,id);
      go({search},{state:{...state,detail}});
    }
    return true;
  }];
}
