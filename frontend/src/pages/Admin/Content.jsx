import {useState} from "react";
import {useAdmin,readForm,number} from "./shared";
import s from "../Clinic.module.css";

const contacts={phone:"تلفن",email:"ایمیل",instagram:"اینستاگرام",telegram:"تلگرام",whatsapp:"واتس‌اپ",youtube:"یوتیوب"};
export function Content(){
  const {data:{site,announcements,workshops},ask}=useAdmin();
  return <div className={s.stack}>
    <section className={s.card}><h2>اطلاعات تماس</h2>
      <p>برای شبکه‌های اجتماعی نشانی کامل https را وارد کنید. برای حذف مقدار ذخیره‌شده فیلد را خالی بگذارید.</p>
      <form className={s.stack} onSubmit={e=>{
        e.preventDefault();
        const fields=Object.fromEntries(Object.entries(readForm(e)).map(([k,v])=>[k,v.trim()||null]));
        ask("ثبت اطلاعات تماس عمومی","action/contact",{...fields,updatedAt:site?.updatedAt??null});
      }}>
        <div className={s.grid}>{Object.entries(contacts).map(([key,label])=><label key={key}>{label}
          <input dir="ltr" name={key} type={key==="email"?"email":key==="phone"?"tel":"url"} defaultValue={site?.[key]??""}/>
        </label>)}</div><div><button>ثبت اطلاعات تماس</button></div>
      </form>
    </section>
    <section className={s.card}><h2>اطلاعیه‌های عمومی</h2>
      <form className={s.stack} onSubmit={e=>{e.preventDefault();ask("انتشار در صفحهٔ اصلی","action/announce",readForm(e));}}>
        <label>متن اطلاعیه<textarea name="message" required minLength={3} maxLength={500}/></label><div><button>انتشار اطلاعیه</button></div>
      </form>
      {announcements.map(row=><div className={s.line} key={row.id}><p>{row.message}</p>
        <button className={s.secondary} onClick={()=>ask("توقف نمایش اطلاعیه","action/withdraw",{id:row.id})}>توقف نمایش</button></div>)}
    </section>
    <section className={s.card}><h2>ثبت‌نام کارگاه‌ها</h2>
      {!workshops.length&&<p>کارگاهی در این بازه نیست.</p>}
      {workshops.map(w=><div className={s.line} key={w.id}><p>{w.title} • {number(w.registered)} از {number(w.capacity)}</p>
        <button className={s.secondary} disabled={!w.registrationOpen&&(w.price!==0||!(w.capacity>w.registered))}
          onClick={()=>ask("تغییر وضعیت ثبت‌نام "+w.title,"action/workshop",{id:w.id,active:!w.registrationOpen})}>
          {w.registrationOpen?"بستن ثبت‌نام":"باز کردن ثبت‌نام"}</button></div>)}
    </section>
  </div>;
}

function draft(q={}){
  return {title:q.title??"",subtitle:q.subtitle??"",type:q.type??"SINGLE",
    choices:(q.options??[]).map(o=>o.label).join("\n"),minValue:q.minValue??1,maxValue:q.maxValue??5};
}
export function Questionnaire(){
  const {data:{questionnaire:current},ask}=useAdmin();
  const [items,setItems]=useState(()=>current?.questions.length?current.questions.map(draft):[draft()]);
  const [error,setError]=useState("");
  function change(i,key,value){
    setError("");setItems(items.map((row,index)=>i===index?{...row,[key]:value}:row));
  }
  function move(i,offset){
    const next=[...items];
    next.splice(i+offset,0,...next.splice(i,1));setItems(next);
  }
  function publish(e){
    e.preventDefault();
    const questions=items.map(({title,subtitle,type,minValue,maxValue,choices})=>({title,subtitle,type,...(
      type==="SCALE"?{minValue:Number(minValue),maxValue:Number(maxValue),options:[]}:
      {options:choices.split("\n").map(v=>v.trim()).filter(Boolean)})}));
    if(questions.some(q=>q.type==="SCALE"?q.minValue>=q.maxValue:
      q.options.length<2||q.options.length>30||q.options.some(o=>o.length>100)||new Set(q.options).size!==q.options.length)){
      setError("بین ۲ تا ۳۰ گزینهٔ متفاوت با حداکثر ۱۰۰ نویسه بنویسید. در سؤال مقیاسی حد پایین باید کوچک‌تر باشد.");return;
    }
    ask("انتشار نسخهٔ جدید","action/publish",{previous:current?.id??0,...readForm(e),questions});
  }
  return <>
    {current&&<div className={s.line}><p>نسخهٔ {number(current.version)} • {current.isActive?"فعال":"غیرفعال"}</p>
      <button className={s.secondary} onClick={()=>ask("تغییر وضعیت نسخهٔ فعلی","action/publication",{id:current.id,active:!current.isActive})}>
        {current.isActive?"غیرفعال کردن نسخه":"فعال کردن نسخه"}</button></div>}
    <p>انتشار، نسخهٔ تازه‌ای برای ثبت‌نام‌های بعدی می‌سازد. پاسخ‌های قبلی حفظ می‌شوند.</p>
    <form className={s.stack} onSubmit={publish}>
      <label>عنوان پرسش‌نامه<input required minLength={2} maxLength={200} name="title" defaultValue={current?.title}/></label>
      {items.map((q,i)=><section key={i} className={s.card+" "+s.stack}>
        <div className={s.line}><h2>سؤال {number(i+1)}</h2><div className={s.actions}>
          <button className={s.secondary} type="button" disabled={!i} onClick={()=>move(i,-1)}>بالاتر</button>
          <button className={s.secondary} type="button" disabled={i===items.length-1} onClick={()=>move(i,1)}>پایین‌تر</button>
          <button className={s.secondary} type="button" disabled={items.length===1} onClick={()=>setItems(items.filter((_,j)=>i!==j))}>حذف از پیش‌نویس</button>
        </div></div>
        <label>متن سؤال<input value={q.title} onChange={e=>change(i,"title",e.target.value)} required maxLength={500}/></label>
        <label>راهنما<input value={q.subtitle} onChange={e=>change(i,"subtitle",e.target.value)} maxLength={1000}/></label>
        <label>نوع سؤال<select value={q.type} onChange={e=>change(i,"type",e.target.value)}>
          <option value="SINGLE">تک‌گزینه‌ای</option><option value="MULTIPLE">چندگزینه‌ای</option><option value="SCALE">مقیاسی</option></select></label>
        {q.type==="SCALE"?<div className={s.grid}>{["minValue","maxValue"].map((key,j)=><label key={key}>{j?"حد بالا":"حد پایین"}
          <input type="number" required min={j} max={99+j} value={q[key]} onChange={e=>change(i,key,e.target.value)}/></label>)}</div>:
          <label>گزینه‌ها (هر گزینه در یک سطر)<textarea rows={4} required value={q.choices} onChange={e=>change(i,"choices",e.target.value)}/></label>}
      </section>)}
      {error&&<p role="alert" className={s.error}>{error}</p>}
      <div className={s.actions}><button type="button" className={s.secondary} disabled={items.length>=60} onClick={()=>setItems([...items,draft()])}>افزودن سؤال</button>
        <button>انتشار نسخهٔ جدید</button></div>
    </form>
  </>;
}
