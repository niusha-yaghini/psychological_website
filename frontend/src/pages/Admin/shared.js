import {createContext, useContext} from "react";
export const AdminContext=createContext(null);
export const useAdmin=()=>useContext(AdminContext);
export const number=value=>Number(value??0).toLocaleString("fa-IR");
export const money=value=>number(value)+" تومان";
export const date=(value,civil=false)=>value?new Date(value).toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short",timeZone:civil?"UTC":"Asia/Tehran"}):"—";
export const labels={PENDING:"در انتظار",CORRECTION:"نیاز به اصلاح",VERIFIED:"تأیید شده",MISSING:"فاقد درخواست",
  SUSPENDED:"تعلیق حرفه‌ای",REJECTED:"رد شده",REVOKED:"لغو صلاحیت",EXPIRED:"منقضی",
  PAID:"پرداخت شده",FAILED:"ناموفق",REFUNDED:"بازپرداخت شده",REVIEW:"نیاز به بررسی",
  CONFIRMED:"قطعی",CANCELLED:"لغو شده",COMPLETED:"برگزار شده",NO_SHOW:"در انتظار تعیین نتیجه",
  CONTINUITY:"تداوم نوبت",ADMIN:"مدیر",DOCTOR:"روان‌شناس",PATIENT:"مراجع",ACTIVE:"فعال",INACTIVE:"غیرفعال",OPEN:"باز",DONE:"بسته",
  APPROVE:"تأیید پروانه",CORRECT:"درخواست اصلاح",DOCUMENT:"درخواست مدرک",REJECT:"رد درخواست",RECHECK:"بررسی مجدد",
  SUSPEND:"تعلیق حرفه‌ای",REVOKE:"لغو صلاحیت",HIDE:"توقف نمایش عمومی",SHOW:"نمایش عمومی",
  PHONE:"تغییر شماره",TECH:"فنی",LICENSE:"پروانه",SETTLEMENT:"تسویه",ACCESS:"دریافت داده",RESTRICT:"محدودسازی داده",ACCOUNT:"حساب کاربری",COMPLAINT:"شکایت",PAYMENT:"پیگیری مالی",APPOINTMENT:"نوبت",ERASURE:"بررسی درخواست حذف",
  INCOMPLETE:"ناقص",UNAVAILABLE:"استعلام در دسترس نیست",MISMATCH:"عدم تطابق",INVALID:"نامعتبر",RESTRICTED:"محدودیت حرفه‌ای",MATCH:"تطابق کامل",OPERATIONAL:"عملیاتی"};
export const text=value=>labels[value]??value??"—";
export const titles={overview:"نمای کلی",patients:"مراجعان",doctors:"روان‌شناسان",appointments:"نوبت‌ها",transactions:"تراکنش‌ها",
  orders:"پیگیری پرداخت",questionnaire:"پرسش‌نامه",content:"محتوای سایت",notices:"اعلان‌ها",support:"پشتیبانی",audit:"تاریخچه مدیریت",comments:"نظارت بر نظرها",access:"بازبینی دسترسی‌ها",media:"رسانه و مجوز"};
export const states={patients:["ACTIVE","INACTIVE"],doctors:["PENDING","VERIFIED","CORRECTION","SUSPENDED","REVOKED","REJECTED","EXPIRED","MISSING","ACTIVE","INACTIVE"],
  appointments:["CONFIRMED","COMPLETED","NO_SHOW","CANCELLED"],transactions:["PAID","FAILED","REFUNDED","PENDING"],
  orders:["PENDING","FAILED","PAID","REVIEW"],support:["OPEN","DONE"]};
export const readForm=event=>Object.fromEntries(new FormData(event.currentTarget));
