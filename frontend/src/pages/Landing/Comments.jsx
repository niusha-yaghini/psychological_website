import {useState, useEffect} from "react";
import {Link} from "react-router-dom";
import PropTypes from "prop-types";
import {FiMessageCircle, FiTrash2} from "react-icons/fi";
import {comments, changeComment} from "../../services/content.service";
import s from "./Library.module.css";

export default function Comments({id, userId}) {
  const [list,setList] = useState([]);
  const [more,setMore] = useState(false);
  const [text,setText] = useState("");
  const [error,setError] = useState("");
  const [pending,setPending] = useState(true);
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    let active = true;
    comments(id,userId).then(({data})=>{
      if (active) {setList(data.items);setMore(data.more);}
    }).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setPending(false);});
    return ()=>{active=false;};
  },[id,userId,retry]);

  async function run(action) {
    setPending(true);
    setError("");
    try { await action(); }
    catch(e){ setError(e.message); }
    finally {setPending(false);}
  }

  function send(e){
    e.preventDefault();
    if(!text.trim() || pending) return;
    run(async()=>{
      const {data}=await changeComment(userId,{workshopId:id,body:text.trim()});
      setList([data,...list]);
      setText("");
    });
  }
  return <section className={s.panel}>
    <h2><FiMessageCircle/> دیدگاه‌ها</h2>
    {userId ? <form onSubmit={send}>
      <label htmlFor="comment">دیدگاه شما عمومی است. لطفاً اطلاعات شخصی یا درمانی ننویسید.</label>
      <textarea id="comment" placeholder="دربارهٔ این کارگاه بنویسید…" maxLength={800} required
        value={text} disabled={pending} onChange={e=>setText(e.target.value)}/>
      <button className={s.action} disabled={pending || !text.trim()}>ارسال دیدگاه</button>
    </form> : <p>برای ثبت دیدگاه <Link to="/login" state={{workshopId:id}}>وارد حساب خود شوید</Link>.</p>}
    {error && <p role="alert">{error} <button onClick={()=>{setError("");setPending(true);setRetry(retry+1);}}>بازخوانی</button></p>}
    {!pending && !error && !list.length && <p>هنوز دیدگاهی ثبت نشده است.</p>}
    {list.map(item=><article key={item.id} className={s.comment}>
      <strong>{item.mine ? "شما" : "کاربر روان‌کوک"}</strong>
      <small>{new Date(item.createdAt).toLocaleDateString("fa-IR")}</small>
      {item.mine && <button disabled={pending} aria-label="حذف دیدگاه" onClick={()=>{
        if(window.confirm("دیدگاه شما حذف شود؟")) run(async()=>{
          await changeComment(userId,{commentId:item.id});
          setList(list.filter(i=>i.id!==item.id));
        });
      }}><FiTrash2/></button>}
      <p>{item.body}</p>
    </article>)}
    {more && <button disabled={pending} onClick={()=>run(async()=>{
      const {data}=await comments(id,userId,list.at(-1)?.id);
      setList([...list,...data.items]);setMore(data.more);
    })}>دیدگاه‌های بیشتر</button>}
  </section>;
}
Comments.propTypes={id:PropTypes.number.isRequired,userId:PropTypes.number};
