import { useState } from "react";
import PropTypes from "prop-types";
import { useDraft } from "../../../../components/Dashboard/navigation";
import { exerciseShape } from "../../../../demo/propTypes";
import s from "./ExerciseFeedback.module.css";

export default function ExerciseFeedback({exercise,appointmentId,save}) {
  const [base,setOriginal]=useState(exercise);
  const original=base.version===exercise.version || base.feedback!==exercise.feedback || base.difficult!==exercise.difficult ? base : exercise;
  const [text,setText]=useState(exercise.feedback ?? "");
  const [hard,setHard]=useState(Boolean(exercise.difficult));
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const changed=text!==(original.feedback ?? "") || hard!==Boolean(original.difficult);
  useDraft(changed);
  async function send(){
    if(busy) return;
    setBusy(true);
    const feedback=text.trim();
    const ok=await save(groups=>groups.map(group=>group.appointmentId!==appointmentId ? group : {
      ...group,exercises:group.exercises.map(row=>row.id!==exercise.id?row:{
        ...row,version:original.version,difficult:hard,feedback,
      }),
    }));
    setBusy(false);
    if(ok===false) return setMessage("ذخیره نشد. متن شما حفظ شده است. نسخهٔ تمرین را بررسی کنید.");
    setText(feedback);
    setOriginal({...original,version:original.version+1,feedback,difficult:hard});
    setMessage("بازخورد برای روان‌شناس ثبت شد.");
  }
  return <section className={s.feedback}>
    <label><input type="checkbox" checked={hard} disabled={busy} onChange={e=>setHard(e.target.checked)}/> انجامش سخت بود</label>
    <label>بازخورد برای روان‌شناس (اختیاری)
      <textarea rows={3} maxLength={500} disabled={busy} value={text} onChange={e=>setText(e.target.value)}/>
    </label>
    <button disabled={!changed||busy} onClick={send}>{busy?"در حال ذخیره…":"ثبت بازخورد"}</button>
    <small role="status">{message || (exercise.reviewed?"روان‌شناس بازخورد را بررسی کرده است.":"")}</small>
  </section>;
}
ExerciseFeedback.propTypes={exercise:exerciseShape,appointmentId:PropTypes.number,save:PropTypes.func};
