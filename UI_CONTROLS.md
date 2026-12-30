# UI control inventory

Generated from JSX by backend/tests/source-review.mjs. See FINAL_PROJECT_AUDIT.md for scope, contracts and executed evidence by feature. Each row represents a source location, including conditional and repeated controls. Event bindings are static evidence only. Table paths are relative to frontend/src.

| Location | Kind | Label or selector | Binding excerpt | Availability |
|---|---|---|---|---|
| `App.jsx:21` | `button` | `بارگذاری دوباره` | `{() => window.location.reload()}` | `—` |
| `App.jsx:22` | `a` | `بازگشت به خانه` | `"/"` | `—` |
| `App.jsx:40` | `Route` | `"/"` | `{<Landing account={workspace.account} />}` | `—` |
| `App.jsx:41` | `Route` | `"/professional"` | `{workspace.professional ?? <Navigate to="/login" replace />}` | `—` |
| `App.jsx:42` | `Route` | `"/login"` | `{workspace.login ?? <Login />}` | `—` |
| `App.jsx:43` | `Route` | `"/signup"` | `{workspace.destination ? <Navigate to={workspace.destination} replace /> : <Signup onCom` | `—` |
| `App.jsx:47` | `Route` | `"/signup/details"` | `{ workspace.destination ? <Navigate to={workspace.destination} replace /> : onboardingAn` | `—` |
| `App.jsx:57` | `Route` | `"/patient-dashboard"` | `{workspace.patient ?? <Navigate to="/login" replace />}` | `—` |
| `App.jsx:61` | `Route` | `"/doctor-dashboard"` | `{workspace.doctor ?? <Navigate to="/login" replace />}` | `—` |
| `App.jsx:65` | `Route` | `"*"` | `{<Navigate to="/" replace />}` | `—` |
| `components/DialogOverlay.jsx:29` | `dialog` | `{label}` | `{onClick}` | `—` |
| `components/Feedback.jsx:20` | `button` | `"بستن پیام"` | `{() => setMessage("")}` | `—` |
| `components/SessionControls.jsx:31` | `button` | `خروج از سایر نشست‌ها` | `{revoke}` | `conditional` |
| `demo/DemoWorkspace.jsx:218` | `button` | `تلاش دوباره` | `{() => refresh(active.current)}` | `—` |
| `demo/DemoWorkspace.jsx:219` | `button` | `بازگشت به ورود` | `{logout}` | `—` |
| `pages/Admin/Account.jsx:23` | `a` | `استعلام از سامانه رسمی ↗` | `"https://my.pcoiran.ir/member/"` | `—` |
| `pages/Admin/Account.jsx:30` | `button` | `بستن مدرک` | `{()=>setImage("")}` | `—` |
| `pages/Admin/Account.jsx:30` | `button` | `بررسی تصویر پروانه` | `{()=>ask("مشاهده مدرک برای احراز صلاحیت","evidence",{doctorId:app.doctorId},r=>setImage(` | `—` |
| `pages/Admin/Account.jsx:32` | `form` | `{s.stack}` | `{submit}` | `—` |
| `pages/Admin/Account.jsx:34` | `select` | `select` | `{e=>choose(e.target.value)}` | `—` |
| `pages/Admin/Account.jsx:35` | `select` | `"source"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:38` | `input` | `"licenseChecked"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:39` | `input` | `"validThrough"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:40` | `select` | `"result"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:43` | `input` | `هویت و مالکیت پروانه را تطبیق دادم.` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:44` | `input` | `فعال بودن پروانه، حوزه و مجاز بودن خدمات را احراز کردم.` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:45` | `textarea` | `"internalNote"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:46` | `textarea` | `"message"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:47` | `button` | `ثبت تصمیم` | `form submit` | `—` |
| `pages/Admin/Account.jsx:64` | `form` | `{s.filters}` | `{e=>{e.preventDefault();ask(state+" · "+name,"action/account", {...readForm(e),userId:us` | `—` |
| `pages/Admin/Account.jsx:66` | `select` | `"reason"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:68` | `button` | `{s.secondary}` | `form submit` | `—` |
| `pages/Admin/Account.jsx:73` | `form` | `{s.card}` | `{e=>{e.preventDefault();ask("ارسال پیام به "+name,"action/notice",{...readForm(e),userId` | `—` |
| `pages/Admin/Account.jsx:74` | `textarea` | `"note"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:74` | `button` | `ارسال اعلان` | `form submit` | `—` |
| `pages/Admin/Account.jsx:76` | `form` | `{s.card}` | `{e=>{ e.preventDefault();const {appointmentId,...rest}=readForm(e); ask("ثبت پیگیری برای` | `—` |
| `pages/Admin/Account.jsx:80` | `select` | `"category"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:81` | `input` | `"appointmentId"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:82` | `textarea` | `"note"` | `container / native / delegated` | `—` |
| `pages/Admin/Account.jsx:83` | `button` | `ثبت پیگیری` | `form submit` | `—` |
| `pages/Admin/Admin.jsx:106` | `a` | `a` | `"/"` | `—` |
| `pages/Admin/Admin.jsx:108` | `form` | `{s.stack}` | `{login}` | `—` |
| `pages/Admin/Admin.jsx:109` | `input` | `"code"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:110` | `input` | `"phone"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:111` | `input` | `"password"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:112` | `button` | `button` | `form submit` | `conditional` |
| `pages/Admin/Admin.jsx:113` | `button` | `بازگشت به ورود` | `{()=>setChallenge(null)}` | `—` |
| `pages/Admin/Admin.jsx:120` | `a` | `a` | `"/"` | `—` |
| `pages/Admin/Admin.jsx:121` | `button` | `منوی مدیریت` | `{()=>setMenu(!menu)}` | `—` |
| `pages/Admin/Admin.jsx:123` | `button` | `button` | `{()=>{setFilters({});navigate(key);}}` | `—` |
| `pages/Admin/Admin.jsx:125` | `button` | `خروج مدیر` | `{async()=>{try{await adminRequest("logout",{userId,body:{}});window.location.reload();}c` | `—` |
| `pages/Admin/Admin.jsx:130` | `button` | `{s.secondary}` | `{()=>navigate(page)}` | `—` |
| `pages/Admin/Admin.jsx:131` | `form` | `{s.filters}` | `{e=>{ e.preventDefault();update(Object.fromEntries(Object.entries(readForm(e)).filter(([` | `—` |
| `pages/Admin/Admin.jsx:135` | `input` | `"q"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:136` | `select` | `"state"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:138` | `select` | `"sort"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:140` | `input` | `"from"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:141` | `input` | `"to"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:142` | `button` | `اعمال فیلتر` | `form submit` | `—` |
| `pages/Admin/Admin.jsx:147` | `button` | `قبلی` | `{()=>update({...filters,page:data.page-1})}` | `conditional` |
| `pages/Admin/Admin.jsx:148` | `button` | `بعدی` | `{()=>update({...filters,page:data.page+1})}` | `conditional` |
| `pages/Admin/Admin.jsx:152` | `form` | `{s.stack}` | `{submit}` | `—` |
| `pages/Admin/Admin.jsx:152` | `input` | `"password"` | `container / native / delegated` | `—` |
| `pages/Admin/Admin.jsx:154` | `button` | `تأیید نهایی` | `form submit` | `conditional` |
| `pages/Admin/Admin.jsx:154` | `button` | `انصراف` | `{()=>setConfirm(null)}` | `conditional` |
| `pages/Admin/Content.jsx:11` | `form` | `{s.stack}` | `{e=>{ e.preventDefault(); const fields=Object.fromEntries(Object.entries(readForm(e)).ma` | `—` |
| `pages/Admin/Content.jsx:17` | `input` | `{key}` | `container / native / delegated` | `—` |
| `pages/Admin/Content.jsx:18` | `button` | `ثبت اطلاعات تماس` | `form submit` | `—` |
| `pages/Admin/Content.jsx:22` | `form` | `{s.stack}` | `{e=>{e.preventDefault();ask("انتشار در صفحهٔ اصلی","action/announce",readForm(e));}}` | `—` |
| `pages/Admin/Content.jsx:23` | `textarea` | `"message"` | `container / native / delegated` | `—` |
| `pages/Admin/Content.jsx:23` | `button` | `انتشار اطلاعیه` | `form submit` | `—` |
| `pages/Admin/Content.jsx:26` | `button` | `توقف نمایش` | `{()=>ask("توقف نمایش اطلاعیه","action/withdraw",{id:row.id})}` | `—` |
| `pages/Admin/Content.jsx:31` | `button` | `{s.secondary}` | `{()=>ask("تغییر وضعیت ثبت‌نام "+w.title,"action/workshop",{id:w.id,active:!w.registratio` | `conditional` |
| `pages/Admin/Content.jsx:66` | `button` | `{s.secondary}` | `{()=>ask("تغییر وضعیت نسخهٔ فعلی","action/publication",{id:current.id,active:!current.is` | `—` |
| `pages/Admin/Content.jsx:69` | `form` | `{s.stack}` | `{publish}` | `—` |
| `pages/Admin/Content.jsx:70` | `input` | `"title"` | `container / native / delegated` | `—` |
| `pages/Admin/Content.jsx:73` | `button` | `بالاتر` | `{()=>move(i,-1)}` | `conditional` |
| `pages/Admin/Content.jsx:74` | `button` | `پایین‌تر` | `{()=>move(i,1)}` | `conditional` |
| `pages/Admin/Content.jsx:75` | `button` | `حذف از پیش‌نویس` | `{()=>setItems(items.filter((_,j)=>i!==j))}` | `conditional` |
| `pages/Admin/Content.jsx:77` | `input` | `متن سؤال` | `{e=>change(i,"title",e.target.value)}` | `—` |
| `pages/Admin/Content.jsx:78` | `input` | `راهنما` | `{e=>change(i,"subtitle",e.target.value)}` | `—` |
| `pages/Admin/Content.jsx:79` | `select` | `select` | `{e=>change(i,"type",e.target.value)}` | `—` |
| `pages/Admin/Content.jsx:82` | `input` | `input` | `{e=>change(i,key,e.target.value)}` | `—` |
| `pages/Admin/Content.jsx:83` | `textarea` | `گزینه‌ها (هر گزینه در یک سطر)` | `{e=>change(i,"choices",e.target.value)}` | `—` |
| `pages/Admin/Content.jsx:86` | `button` | `افزودن سؤال` | `{()=>setItems([...items,draft()])}` | `conditional` |
| `pages/Admin/Content.jsx:87` | `button` | `انتشار نسخهٔ جدید` | `form submit` | `—` |
| `pages/Admin/Records.jsx:47` | `button` | `بررسی حساب` | `{()=>navigate(page,row.id)}` | `—` |
| `pages/Admin/Records.jsx:53` | `button` | `پیگیری حساب مراجع` | `{()=>navigate("patients",row.patient.userId)}` | `—` |
| `pages/Admin/Records.jsx:61` | `form` | `{s.stack}` | `{e=>{e.preventDefault();ask("بستن درخواست شماره "+row.id,"action/resolve",{...readForm(e` | `—` |
| `pages/Admin/Records.jsx:62` | `textarea` | `"note"` | `container / native / delegated` | `—` |
| `pages/Admin/Records.jsx:63` | `button` | `بستن درخواست` | `form submit` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:189` | `Link` | `{styles.backToHome}` | `"/"` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:205` | `form` | `{styles.verificationForm}` | `{(event) => { event.preventDefault(); void requestCode(); }}` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:225` | `input` | `می‌خواهم پاسخ‌های پرسش‌نامه در حسابم ذخیره شود. در صورت انتخاب نکردن، حساب بدون ارسال پا` | `{e => setStoreAnswers(e.target.checked)}` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:234` | `input` | `"auth-username"` | `{(event) => setUsername(event.target.value)}` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:257` | `input` | `"auth-phone"` | `{(event) => setPhone( normalizeDigits(event.target.value).replace(/\D/g, "").replace(/^(` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:281` | `button` | `{styles.btnVerification}` | `form submit` | `conditional` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:309` | `button` | `ویرایش درخواست` | `{props.onEdit}` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:309` | `Link` | `{styles.btnBack}` | `{isSignup ? "/login" : "/signup"}` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:331` | `input` | `{'رقم ${index + 1} کد تأیید'}` | `{(event) => handleCodeChange(index, event.target.value) }` | `—` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:361` | `button` | `{styles.btnVerification}` | `{verifyCode}` | `conditional` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:387` | `button` | `ارسال مجدد کد` | `{requestCode}` | `conditional` |
| `pages/Auth/PhoneVerification/PhoneVerification.jsx:396` | `button` | `تغییر شماره` | `{() => { setStep("phone"); setCode(Array(6).fill("")); setError(""); }}` | `—` |
| `pages/Auth/Signup/Signup.jsx:90` | `button` | `رد کردن همه سؤالات` | `{() => finishOnboarding({})}` | `—` |
| `pages/Auth/Signup/Signup.jsx:152` | `button` | `شروع پاسخ به سوالات` | `{() => { setSliderValue(questions[0].max ?? 5); setCurrentStep(0); }}` | `conditional` |
| `pages/Auth/Signup/Signup.jsx:155` | `Link` | `ثبت‌نام روان‌شناس` | `"/professional"` | `—` |
| `pages/Auth/Signup/Signup.jsx:159` | `button` | `تلاش دوباره` | `{() => { setLoadError(false); setAttempt((value) => value + 1); }}` | `—` |
| `pages/Auth/Signup/Signup.jsx:237` | `button` | `{'${styles.optionCard} ${ selectedOption === opt.id ? styles.selected : "" }'}` | `{() => setSelectedOption(opt.id)}` | `—` |
| `pages/Auth/Signup/Signup.jsx:258` | `button` | `{'${styles.optionCard} ${ selectedMulti.includes(opt.id) ? styles.selected : "" }'}` | `{() => { if (selectedMulti.includes(opt.id)) { setSelectedMulti( selectedMulti.filter((i` | `—` |
| `pages/Auth/Signup/Signup.jsx:293` | `div` | `{'${styles.sliderEmojiWrapper} ${ sliderValue >= value ? styles.active : "" }'}` | `{() => setSliderValue(value)}` | `—` |
| `pages/Auth/Signup/Signup.jsx:315` | `input` | `{currentQuestion.title}` | `{(e) => setSliderValue(parseInt(e.target.value))}` | `—` |
| `pages/Auth/Signup/Signup.jsx:345` | `button` | `قبلی` | `{handlePrev}` | `conditional` |
| `pages/Auth/Signup/Signup.jsx:362` | `button` | `رد کردن این سؤال` | `{handleSkipQuestion}` | `—` |
| `pages/Auth/Signup/Signup.jsx:369` | `button` | `{'${styles.btnNav} ${styles.btnNext}'}` | `{handleNext}` | `—` |
| `pages/DrDashboard/components/Appointments/Appointments.jsx:91` | `button` | `{'${styles.filterTab} ${ activeFilter === filter.id ? styles.active : "" }'}` | `{() => setActiveFilter(filter.id)}` | `—` |
| `pages/DrDashboard/components/Appointments/Appointments.jsx:206` | `button` | `{styles.btnDoctorCancel}` | `{() => handleDoctorCancel(app)}` | `—` |
| `pages/DrDashboard/components/Appointments/Appointments.jsx:211` | `button` | `{styles.btnComplete}` | `{() => handleComplete(app)}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:163` | `button` | `"هفته قبل"` | `{() => setWeekOffset(weekOffset - 1)}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:173` | `button` | `"هفته بعد"` | `{() => setWeekOffset(weekOffset + 1)}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:182` | `button` | `امروز` | `{() => setWeekOffset(0)}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:280` | `div` | `{'${styles.calendarEvent} ${colorClass}'}` | `{() => setSelectedAppointment(appointment)}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:335` | `DialogOverlay` | `"جزئیات جلسه"` | `{onClose}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:336` | `div` | `{styles.calendarAppointmentModal}` | `{(e) => e.stopPropagation()}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:342` | `button` | `✕` | `{onClose}` | `—` |
| `pages/DrDashboard/components/CalendarView/CalendarView.jsx:408` | `button` | `بستن` | `{onClose}` | `—` |
| `pages/DrDashboard/components/DashboardOverview/DashboardOverview.jsx:119` | `a` | `ورود به جلسه` | `{session.meetingLink}` | `—` |
| `pages/DrDashboard/components/DashboardOverview/DashboardOverview.jsx:120` | `button` | `{styles.sessionAction}` | `{() => setActiveTab( getDisplayStatus(session) === "awaiting-confirmation" // !session.i` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:252` | `button` | `طراحی تمرین جدید` | `{handleOpenCreateModal}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:270` | `select` | `"exercise-patient"` | `{(e) => setFilterPatientId(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:286` | `select` | `"exercise-status"` | `{e => setFilterStatus(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:293` | `select` | `"exercise-type"` | `{(e) => setFilterType(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:318` | `button` | `{styles.patientExercisesHeader}` | `{() => setCollapsedPatients((previous) => { const next = new Set(previous); if (next.has` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:358` | `button` | `{styles.patientAppointmentHeader}` | `{() => setCollapsedAppointments((previous) => { const next = new Set(previous); if (next` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:413` | `button` | `{ styles.exerciseAccordionToggle }` | `{() => setCollapsedExercises((previous) => { const next = new Set(previous); if (next.ha` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:471` | `button` | `"ویرایش تمرین"` | `{() => handleOpenEditModal(exercise) }` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:482` | `button` | `"حذف تمرین"` | `{() => handleDeleteExercise(exercise) }` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:570` | `button` | `+ طراحی اولین تمرین` | `{handleOpenCreateModal}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:666` | `DialogOverlay` | `"انتخاب جلسه"` | `container / native / delegated` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:670` | `button` | `✕` | `{onClose}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:683` | `input` | `{styles.patientSearchInput}` | `{(e) => setSearchQuery(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:704` | `button` | `{styles.patientSelectGroupHeader}` | `{() => setExpandedPatientId( isExpanded ? null : group.patientId, ) }` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:728` | `button` | `{styles.patientSelectAppointment}` | `{() => onSelect(app)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:766` | `button` | `انصراف` | `{onClose}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:908` | `DialogOverlay` | `"طراحی تمرین"` | `container / native / delegated` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:912` | `button` | `✕` | `{onClose}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:932` | `input` | `{styles.formInput}` | `{(e) => updateField("title", e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:944` | `textarea` | `{styles.formInput}` | `{(e) => updateField("description", e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:957` | `select` | `{styles.formSelect}` | `{(e) => updateField("type", e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:969` | `select` | `{styles.formSelect}` | `{(e) => updateField("priority", e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:986` | `button` | `{'${styles.iconOption} ${ form.icon === icon ? styles.iconOptionActive : "" }'}` | `{() => updateField("icon", icon)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:1025` | `input` | `{styles.formInput}` | `{(e) => updateInstruction(index, e.target.value)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:1033` | `button` | `✕` | `{() => removeInstruction(index)}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:1044` | `button` | `+ افزودن مرحله` | `{addInstruction}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:1055` | `button` | `انصراف` | `{onClose}` | `—` |
| `pages/DrDashboard/components/Exercises/Exercises.jsx:1058` | `button` | `{styles.btnConfirmModal}` | `{handleSave}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:450` | `select` | `{styles.formSelect}` | `{(e) => handleRangeChange(e.target.value)}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:626` | `button` | `"بازه قبلی"` | `{handlePreviousPeriod}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:637` | `button` | `"بازه بعدی"` | `{handleNextPeriod}` | `conditional` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:648` | `button` | `امروز` | `{() => setPeriodOffset(0)}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:826` | `button` | `همه ( )` | `{() => setPaymentFilter("all")}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:835` | `button` | `پرداخت شده ( )` | `{() => setPaymentFilter("paid")}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:844` | `button` | `پرداخت نشده ( )` | `{() => setPaymentFilter("unpaid")}` | `—` |
| `pages/DrDashboard/components/FinancialView/FinancialView.jsx:919` | `button` | `{ appointment.paymentLocked ? "وضعیت پرداخت توسط سامانه تعیین می‌شود" : appointment.isPa` | `{() => handleTogglePaid(appointment)}` | `conditional` |
| `pages/DrDashboard/components/NotificationDropdown/NotificationDropdown.jsx:50` | `button` | `"مشاهده اعلان‌ها"` | `{() => setIsOpen((prev) => !prev)}` | `—` |
| `pages/DrDashboard/components/NotificationDropdown/NotificationDropdown.jsx:75` | `button` | `همه پیام‌ها خوانده شدند.` | `{onMarkAllAsRead}` | `—` |
| `pages/DrDashboard/components/NotificationDropdown/NotificationDropdown.jsx:89` | `button` | `{styles.dropdownItem}` | `{() => onMarkAsRead(notification.id)}` | `—` |
| `pages/DrDashboard/components/NotificationDropdown/NotificationDropdown.jsx:126` | `button` | `مشاهده همه اعلان‌ها ( )` | `{() => { setIsOpen(false); onViewAll(); }}` | `—` |
| `pages/DrDashboard/components/Notifications/Notifications.jsx:41` | `button` | `✓ همه خوانده شدند` | `{onMarkAllAsRead}` | `—` |
| `pages/DrDashboard/components/Notifications/Notifications.jsx:50` | `button` | `همه` | `{() => setFilter("all")}` | `—` |
| `pages/DrDashboard/components/Notifications/Notifications.jsx:61` | `button` | `خوانده نشده` | `{() => setFilter("unread")}` | `—` |
| `pages/DrDashboard/components/Notifications/Notifications.jsx:74` | `button` | `خوانده شده` | `{() => setFilter("read")}` | `—` |
| `pages/DrDashboard/components/Notifications/Notifications.jsx:93` | `div` | `{'${styles.notificationCard} ${ !notification.isRead ? styles.unread : "" }'}` | `{() => onMarkAsRead(notification.id)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:317` | `input` | `{styles.patientSearchInput}` | `{(e) => setSearchQuery(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:325` | `button` | `"پاک کردن"` | `{() => setSearchQuery("")}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:352` | `button` | `{'${styles.patientListItem} ${ isSelected ? styles.patientListItemActive : "" }'}` | `{() => handleSelectPatient(patient.id)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:384` | `button` | `"بازگشت به لیست"` | `{handleCloseRecord}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:407` | `button` | `{'${styles.patientRecordTab} ${ activeTab === tab.id ? styles.patientRecordTabActive : "` | `{() => setActiveTab(tab.id)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:521` | `button` | `+ افزودن دارو` | `{handleOpenMedicationModal}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:582` | `button` | `ثبت اتمام دوره` | `{() => changeMedication(med, "completed")}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:583` | `button` | `ثبت قطع مصرف` | `{() => changeMedication(med, "stopped")}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:600` | `button` | `+ افزودن اولین دارو` | `{handleOpenMedicationModal}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:733` | `button` | `{styles.patientSessionNoteBtn}` | `{() => handleOpenNoteModal(appointment)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:770` | `button` | `{styles.patientNoteHeaderBtn}` | `{() => setExpandedAppointmentId( isExpanded ? null : appointment.id, ) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:815` | `button` | `ویرایش` | `{() => handleOpenNoteModal(appointment) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:906` | `textarea` | `{styles.generalNotesTextarea}` | `{(e) => setGeneralNotesInput(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:922` | `button` | `ذخیره توضیحات` | `{handleSaveGeneralNotes}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:944` | `DialogOverlay` | `"یادداشت جلسه"` | `container / native / delegated` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:948` | `button` | `✕` | `{() => { setShowNoteModal(false); setNoteInput(""); setSelectedAppointmentForNote(null);` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:976` | `textarea` | `{styles.noteTextarea}` | `{(e) => setNoteInput(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:997` | `button` | `انصراف` | `{() => { setShowNoteModal(false); setNoteInput(""); setSelectedAppointmentForNote(null);` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1007` | `button` | `ذخیره یادداشت` | `{handleSaveNote}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1019` | `DialogOverlay` | `"افزودن دارو"` | `container / native / delegated` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1023` | `button` | `✕` | `{() => setShowMedicationModal(false)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1035` | `input` | `{styles.formInput}` | `{(e) => setMedicationForm((prev) => ({ ...prev, name: e.target.value, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1053` | `input` | `{styles.formInput}` | `{(e) => setMedicationForm((prev) => ({ ...prev, dosage: e.target.value, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1068` | `input` | `{styles.formInput}` | `{(e) => setMedicationForm((prev) => ({ ...prev, frequency: e.target.value, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1087` | `DatePicker` | `DatePicker` | `{(date) => setMedicationForm((prev) => ({ ...prev, startDate: date, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1106` | `DatePicker` | `DatePicker` | `{(date) => setMedicationForm((prev) => ({ ...prev, endDate: date, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1129` | `input` | `{styles.formInput}` | `read only` | `read only` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1138` | `select` | `{styles.formSelect}` | `{(e) => setMedicationForm((prev) => ({ ...prev, status: e.target.value, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1158` | `textarea` | `{styles.formInput}` | `{(e) => setMedicationForm((prev) => ({ ...prev, notes: e.target.value, })) }` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1174` | `button` | `انصراف` | `{() => setShowMedicationModal(false)}` | `—` |
| `pages/DrDashboard/components/Patients/PatientsList.jsx:1180` | `button` | `افزودن دارو` | `{handleSaveMedication}` | `—` |
| `pages/DrDashboard/components/Profile/DoctorProfile.jsx:33` | `button` | `{styles.editBtn}` | `{() => setDraft(draft === null ? profile.bio ?? "" : null)}` | `conditional` |
| `pages/DrDashboard/components/Profile/DoctorProfile.jsx:44` | `form` | `form` | `{async event => { event.preventDefault(); setSaving(true); try { if (await onSave({ bio:` | `—` |
| `pages/DrDashboard/components/Profile/DoctorProfile.jsx:51` | `textarea` | `معرفی عمومی` | `{event => setDraft(event.target.value)}` | `—` |
| `pages/DrDashboard/components/Profile/DoctorProfile.jsx:53` | `button` | `ذخیره` | `form submit` | `conditional` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:215` | `button` | `جلسات پیش‌رو` | `{() => setActiveTab("upcoming")}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:226` | `button` | `تاریخچه جلسات` | `{() => setActiveTab("past")}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:275` | `input` | `{styles.inlineLinkInput}` | `{(e) => setLinkInput(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:292` | `button` | `"ذخیره"` | `{() => handleSaveMeetingLink(nextSession)}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:299` | `button` | `"انصراف"` | `{() => { setLinkInput(""); setIsEditingLink(false); }}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:320` | `button` | `"ویرایش لینک"` | `{() => { setLinkInput(nextSession.meetingLink); setIsEditingLink(true); }}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:340` | `button` | `+ افزودن لینک جلسه` | `{() => { setLinkInput(""); setIsEditingLink(true); }}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:353` | `button` | `ورود به جلسه` | `{() => handleStartSession(nextSession)}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:455` | `button` | `ورود به جلسه` | `{() => handleStartSession(session)}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:463` | `button` | `لغو جلسه` | `{async () => { if ( window.confirm( 'آیا از لغو جلسه ${session.patient} اطمینان دارید؟',` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:564` | `button` | `{styles.btnNote}` | `{() => handleOpenNoteModal(session)}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:586` | `DialogOverlay` | `"یادداشت جلسه"` | `container / native / delegated` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:590` | `button` | `✕` | `{() => { setShowNoteModal(false); setNoteInput(""); setSelectedSessionForNote(null); }}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:615` | `textarea` | `{styles.noteTextarea}` | `{(e) => setNoteInput(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:635` | `button` | `انصراف` | `{() => { setShowNoteModal(false); setNoteInput(""); setSelectedSessionForNote(null); }}` | `—` |
| `pages/DrDashboard/components/Sessions/Sessions.jsx:645` | `button` | `ذخیره یادداشت` | `{handleSaveNote}` | `—` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:20` | `input` | `input` | `{() => setDraft(prev => ({ ...prev, [key]: prev[key].includes(value) ? prev[key].filter(` | `—` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:38` | `input` | `"نمایش اعلان‌ها"` | `{(event) => updatePreference("notificationsEnabled", event.target.checked)}` | `—` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:46` | `button` | `{styles.settingBtn}` | `{() => {setClosed((profile.closedDates // []).join("، ")); setDraft(draft ? null : { ava` | `conditional` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:49` | `form` | `{styles.schedule}` | `{async event => { event.preventDefault(); setBusy(true); try { if (await saveSchedule({ ` | `—` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:59` | `input` | `تعطیلی‌های موردی` | `{e => setClosed(e.target.value)}` | `—` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:62` | `button` | `ذخیره برنامه` | `form submit` | `conditional` |
| `pages/DrDashboard/components/Settings/DoctorSettings.jsx:67` | `input` | `"حالت شب"` | `{(event) => updatePreference("darkMode", event.target.checked)}` | `—` |
| `pages/DrDashboard/components/Sidebar/Sidebar.jsx:25` | `button` | `{isCollapsed ? "باز کردن منو" : "جمع کردن منو"}` | `{onToggle}` | `—` |
| `pages/DrDashboard/components/Sidebar/Sidebar.jsx:34` | `button` | `{item.label}` | `{() => setActiveTab(item.id)}` | `—` |
| `pages/DrDashboard/components/Sidebar/Sidebar.jsx:65` | `button` | `{item.label}` | `{() => setActiveTab(item.id)}` | `—` |
| `pages/DrDashboard/components/Sidebar/Sidebar.jsx:81` | `button` | `"خروج"` | `{onLogout}` | `—` |
| `pages/Landing/Landing.jsx:113` | `button` | `تلاش دوباره` | `{() => { setLoading(true); setRequestAttempt((attempt) => attempt + 1); }}` | `—` |
| `pages/Landing/Landing.jsx:171` | `nav` | `"site-menu"` | `{() => setMenu(false)}` | `—` |
| `pages/Landing/Landing.jsx:172` | `a` | `خانه` | `"#"` | `—` |
| `pages/Landing/Landing.jsx:173` | `a` | `مسیر درمان` | `"#howItWorks"` | `—` |
| `pages/Landing/Landing.jsx:174` | `a` | `خدمات` | `"#theapyArea"` | `—` |
| `pages/Landing/Landing.jsx:175` | `a` | `کارگاه‌ها` | `"#workshops"` | `—` |
| `pages/Landing/Landing.jsx:176` | `a` | `پادکست‌ها` | `"#podcasts"` | `—` |
| `pages/Landing/Landing.jsx:179` | `Link` | `پنل کاربری` | `{account.limited ? "/professional" : account.role === "PATIENT" ? "/patient-dashboard" :` | `—` |
| `pages/Landing/Landing.jsx:180` | `Link` | `ورود` | `"/login"` | `—` |
| `pages/Landing/Landing.jsx:183` | `Link` | `ثبت‌نام` | `"/signup"` | `—` |
| `pages/Landing/Landing.jsx:188` | `button` | `"فهرست"` | `{() => setMenu(!menu)}` | `—` |
| `pages/Landing/Landing.jsx:210` | `Link` | `چطوری اولین قدم رو بردارم؟` | `"/signup"` | `—` |
| `pages/Landing/Landing.jsx:311` | `Link` | `شروع کنید` | `"/signup"` | `—` |
| `pages/Landing/Landing.jsx:556` | `button` | `کارگاه‌های پیش‌رو` | `{() => setActiveTab("upcoming")}` | `—` |
| `pages/Landing/Landing.jsx:564` | `button` | `کارگاه‌های گذشته` | `{() => setActiveTab("past")}` | `—` |
| `pages/Landing/Landing.jsx:631` | `button` | `لغو ثبت‌نام من` | `{() => reserve(workshop.id, false)}` | `conditional` |
| `pages/Landing/Landing.jsx:634` | `Link` | `ورود برای ثبت‌نام` | `"/login"` | `—` |
| `pages/Landing/Landing.jsx:635` | `button` | `ثبت‌نام رایگان` | `{() => reserve(workshop.id, true)}` | `conditional` |
| `pages/Landing/Landing.jsx:642` | `button` | `{styles.btnWorkshop}` | `{() => {setNotice(""); setExpanded(expanded === workshop.id ? null : workshop.id);}}` | `—` |
| `pages/Landing/Landing.jsx:706` | `audio` | `{playing.title}` | `{playing.audioUrl}` | `—` |
| `pages/Landing/Landing.jsx:721` | `Link` | `مشاهده همه ←` | `"/podcasts"` | `—` |
| `pages/Landing/Landing.jsx:777` | `button` | `"پخش پادکست"` | `{() => play(latestPodcast)}` | `—` |
| `pages/Landing/Landing.jsx:793` | `button` | `"اشتراک‌گذاری پادکست"` | `{share}` | `—` |
| `pages/Landing/Landing.jsx:956` | `button` | `{'شنیدن ${podcast.title}'}` | `{() => play(podcast)}` | `—` |
| `pages/Landing/Landing.jsx:1012` | `a` | `اینستاگرام` | `{socialMedia.instagram}` | `—` |
| `pages/Landing/Landing.jsx:1020` | `a` | `تلگرام` | `{socialMedia.telegram}` | `—` |
| `pages/Landing/Landing.jsx:1028` | `a` | `واتس‌اپ` | `{socialMedia.whatsapp}` | `—` |
| `pages/Landing/Landing.jsx:1036` | `a` | `بله` | `{socialMedia.youtube}` | `—` |
| `pages/Landing/Landing.jsx:1050` | `a` | `خانه` | `"#"` | `—` |
| `pages/Landing/Landing.jsx:1051` | `a` | `مسیر درمان` | `"#howItWorks"` | `—` |
| `pages/Landing/Landing.jsx:1052` | `a` | `خدمات تخصصی` | `"#theapyArea"` | `—` |
| `pages/Landing/Landing.jsx:1056` | `a` | `کارگاه‌ها` | `"#workshops"` | `—` |
| `pages/Landing/Landing.jsx:1057` | `a` | `پادکست‌ها` | `"#podcasts"` | `—` |
| `pages/Landing/Landing.jsx:1058` | `a` | `روان‌شناسان` | `"#doctors"` | `—` |
| `pages/Landing/Landing.jsx:1062` | `a` | `تماس با ما` | `{"tel:" + socialMedia.phone}` | `—` |
| `pages/Landing/Landing.jsx:1063` | `a` | `ایمیل` | `{"mailto:" + socialMedia.email}` | `—` |
| `pages/Landing/Landing.jsx:1064` | `a` | `کلینیک‌ها` | `"#clinics"` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:204` | `button` | `رزرو نوبت جدید` | `{() => setShowModal(true)}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:225` | `button` | `&nbsp;` | `{() => setActiveFilter(filter.id)}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:330` | `button` | `لغو نوبت` | `{() => handleCancelAppointment(appointment.id) }` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:340` | `button` | `لغو غیرفعال (۲۴ ساعت یا کمتر)` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:356` | `button` | `+ رزرو نوبت جدید` | `{() => setShowModal(true)}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:368` | `DialogOverlay` | `"لغو نوبت"` | `container / native / delegated` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:372` | `button` | `✕` | `{() => setShowCancelModal(false)}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:387` | `textarea` | `{styles.cancelTextarea}` | `{(e) => setCancelReason(e.target.value)}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:397` | `button` | `انصراف` | `{() => setShowCancelModal(false)}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:403` | `button` | `تأیید لغو` | `{confirmCancelAppointment}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:584` | `dialog` | `"رزرو نوبت"` | `container / native / delegated` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:596` | `button` | `"بستن"` | `{onClose}` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:634` | `button` | `{'${styles.doctorCard} ${ selectedDoctor?.id === doctor.id ? styles.selected : "" }'}` | `{() => { setSelectedDoctor(doctor); setSelectedDate(null); setSelectedTimes([]); }}` | `—` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:686` | `button` | `"هفته قبل"` | `{() => { setSelectedTimes([]); setSelectedDate(null); setWeekOffset(weekOffset - 1); }}` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:703` | `button` | `"هفته بعد"` | `{() => { setSelectedTimes([]); setSelectedDate(null); setWeekOffset(weekOffset + 1); }}` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:721` | `button` | `{'${styles.dateBtn} ${ selectedDate === day ? styles.selected : "" } ${isDisabled ? styl` | `{() => { if (!isDisabled) { if (selectedDate !== day) { setSelectedTimes([]); } setSelec` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:764` | `button` | `{isBooked ? "این بازه رزرو شده یا در انتظار تأیید است" : ""}` | `{() => !isDisabled && handleTimeClick(time)}` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:869` | `button` | `قبلی` | `{() => { if (selectedUnavailable) setSelectedTimes([]); setStep(step - 1); }}` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:877` | `button` | `{styles.btnNext}` | `{() => { if (step === 1 && !selectedDoctor) { notify("لطفاً یک روانشناس انتخاب کنید."); ` | `conditional` |
| `pages/PatientDashboard/components/Appointments/Appointments.jsx:899` | `button` | `{styles.btnConfirm}` | `{async () => { const persianDate = getDateFromWeekDay( selectedDate, weekOffset, ); cons` | `conditional` |
| `pages/PatientDashboard/components/DashboardOverview/DashboardOverview.jsx:71` | `button` | `مشاهده جلسه` | `{() => setActiveTab("sessions")}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:241` | `select` | `"exercise-appointment"` | `{(e) => { setSelectedAppointmentId(e.target.value); setSelectedExercise(null); setFilter` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:282` | `button` | `همه` | `{() => setFilter("all")}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:294` | `button` | `روزانه` | `{() => setFilter("daily")}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:309` | `button` | `هفتگی` | `{() => setFilter("weekly")}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:324` | `button` | `یک‌باره` | `{() => setFilter("one_time")}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:342` | `input` | `نمایش انجام‌شده‌ها` | `{(e) => setShowCompleted(e.target.checked)}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:381` | `button` | `{ isCompleted ? "علامت‌گذاری به‌عنوان انجام‌نشده" : "علامت‌گذاری به‌عنوان انجام‌شده" }` | `{() => toggleComplete(exercise.id, selectedAppointment.id) }` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:446` | `button` | `{styles.expandBtn}` | `{() => setSelectedExercise(isExpanded ? null : exercise.id) }` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:545` | `button` | `گزارش پیشرفت تمرین‌ها` | `{onReport}` | `—` |
| `pages/PatientDashboard/components/Exercises/Exercises.jsx:549` | `button` | `اشتراک‌گذاری با روانشناس` | `{() => notify("روان‌شناس وضعیت تمرین‌هایی را که برای شما تعیین کرده در پنل خود می‌بیند. ` | `—` |
| `pages/PatientDashboard/components/NotificationDropdown/NotificationDropdown.jsx:40` | `button` | `{styles.notificationBtn}` | `{() => setIsOpen(!isOpen)}` | `—` |
| `pages/PatientDashboard/components/NotificationDropdown/NotificationDropdown.jsx:57` | `button` | `همه پیام ها خوانده شدند.` | `{() => { onMarkAllAsRead(); }}` | `—` |
| `pages/PatientDashboard/components/NotificationDropdown/NotificationDropdown.jsx:71` | `div` | `{styles.dropdownItem}` | `{() => { onMarkAsRead(notification.id); }}` | `—` |
| `pages/PatientDashboard/components/NotificationDropdown/NotificationDropdown.jsx:105` | `button` | `مشاهده همه اعلان‌ها ( )` | `{() => { setIsOpen(false); }}` | `—` |
| `pages/PatientDashboard/components/Notifications/Notifications.jsx:59` | `button` | `✓ همه پیام ها خوانده شدند` | `{markAllAsRead}` | `—` |
| `pages/PatientDashboard/components/Notifications/Notifications.jsx:67` | `button` | `همه &nbsp;` | `{() => setFilter("all")}` | `—` |
| `pages/PatientDashboard/components/Notifications/Notifications.jsx:76` | `button` | `خوانده نشده &nbsp;` | `{() => setFilter("unread")}` | `—` |
| `pages/PatientDashboard/components/Notifications/Notifications.jsx:87` | `button` | `خوانده شده &nbsp;` | `{() => setFilter("read")}` | `—` |
| `pages/PatientDashboard/components/Notifications/Notifications.jsx:106` | `button` | `{'${styles.notificationCard} ${ !notification.isRead ? styles.unread : "" }'}` | `{() => markAsRead(notification.id)}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:42` | `button` | `{styles.editProfileBtn}` | `{() => { setFormData(profileData.formData); setIsEditing(!isEditing); }}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:68` | `input` | `"firstName"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:76` | `input` | `"lastName"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:123` | `button` | `اطلاعات شخصی` | `{() => setActiveTab("info")}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:131` | `button` | `اطلاعات درمانی` | `{() => setActiveTab("medical")}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:150` | `input` | `"firstName"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:164` | `input` | `"lastName"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:178` | `input` | `"phone"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:192` | `input` | `"email"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:206` | `select` | `"gender"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:222` | `input` | `"birthDate"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:237` | `input` | `"occupation"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:251` | `input` | `"education"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:265` | `textarea` | `"address"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:285` | `input` | `"emergencyContact"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:299` | `input` | `"emergencyRelation"` | `{handleInputChange}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:315` | `button` | `ذخیره تغییرات` | `{handleSave}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:318` | `button` | `✕ انصراف` | `{() => { setFormData(profileData.formData); setIsEditing(false); }}` | `—` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:381` | `button` | `"برای دریافت گزارش با کلینیک تماس بگیرید"` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Profile/PatientProfile.jsx:384` | `button` | `"نیازمند تعیین مجوز اشتراک‌گذاری"` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:206` | `button` | `جلسات پیش‌رو &nbsp;` | `{() => setActiveTab("upcoming")}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:215` | `button` | `تاریخچه جلسات &nbsp;` | `{() => setActiveTab("past")}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:250` | `a` | `ورود به جلسه` | `{meetingLink}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:260` | `button` | `{isNextOngoing ? "لینک جلسه هنوز ثبت نشده است" : "در زمان برگزاری جلسه فعال می‌شود"}` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:361` | `button` | `لغو نوبت` | `{() => handleCancelSession(session)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:368` | `button` | `{styles.btnCancelDisabled}` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:439` | `button` | `ثبت نظر` | `{() => handleOpenReviewModal(session)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:460` | `DialogOverlay` | `"لغو نوبت"` | `container / native / delegated` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:464` | `button` | `✕` | `{() => setShowCancelModal(false)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:479` | `textarea` | `{styles.cancelTextarea}` | `{(e) => setCancelReason(e.target.value)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:489` | `button` | `انصراف` | `{() => setShowCancelModal(false)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:495` | `button` | `تأیید لغو` | `{confirmCancelSession}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:508` | `DialogOverlay` | `"ثبت نظر"` | `container / native / delegated` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:513` | `button` | `✕` | `{handleCloseReviewModal}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:543` | `button` | `{'${star} ستاره'}` | `{() => setRating(star)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:566` | `textarea` | `{styles.reviewTextarea}` | `{(e) => setComment(e.target.value)}` | `—` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:586` | `button` | `انصراف` | `{handleCloseReviewModal}` | `conditional` |
| `pages/PatientDashboard/components/Sessions/Sessions.jsx:593` | `button` | `{styles.btnSubmitReview}` | `{handleSubmitReview}` | `conditional` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:85` | `input` | `"یادآوری جلسات"` | `{() => toggleSetting("sessionReminder", "enabled")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:101` | `button` | `ساعت قبل` | `{() => changeTiming("sessionReminder", hours)}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:129` | `input` | `input` | `{() => toggleSetting("exerciseReminder", "enabled")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:143` | `button` | `پیامک` | `{() => changeMethod("exerciseReminder", "sms")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:170` | `input` | `input` | `{() => toggleSetting("therapistMessages", "enabled")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:184` | `button` | `پیامک` | `{() => changeMethod("therapistMessages", "sms")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:194` | `button` | `ایمیل` | `{() => changeMethod("therapistMessages", "email")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:220` | `input` | `input` | `{() => toggleSetting("weeklyReport", "enabled")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:234` | `button` | `ایمیل` | `{() => changeMethod("weeklyReport", "email")}` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:268` | `input` | `"حالت شب"` | `{() => setDisplaySettings((prev) => ({ ...prev, darkMode: !prev.darkMode, })) }` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:287` | `input` | `نمایش پیام‌های خوانده‌شده` | `{() => setDisplaySettings(prev => ({...prev, showReadNotifications: !prev.showReadNotifi` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:301` | `button` | `فارسی` | `{() => setDisplaySettings((prev) => ({ ...prev, language: "fa" })) }` | `—` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:311` | `button` | `"در دسترس نیست"` | `{() => setDisplaySettings((prev) => ({ ...prev, language: "en" })) }` | `disabled` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:340` | `button` | `تغییر` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Settings/PatientSettings.jsx:351` | `button` | `🗑️ حذف حساب کاربری` | `disabled` | `disabled` |
| `pages/PatientDashboard/components/Sidebar/Sidebar.jsx:26` | `button` | `{isCollapsed ? "باز کردن منو" : "جمع کردن منو"}` | `{onToggle}` | `—` |
| `pages/PatientDashboard/components/Sidebar/Sidebar.jsx:36` | `button` | `{item.label}` | `{() => setActiveTab(item.id)}` | `—` |
| `pages/PatientDashboard/components/Sidebar/Sidebar.jsx:68` | `button` | `{item.label}` | `{() => setActiveTab(item.id)}` | `—` |
| `pages/PatientDashboard/components/Sidebar/Sidebar.jsx:85` | `button` | `"خروج"` | `{onLogout}` | `—` |
| `pages/PatientDashboard/PatientDashboard.jsx:528` | `a` | `کارگاه‌ها` | `"/#workshops"` | `—` |
| `pages/Professional/Professional.jsx:77` | `Link` | `Link` | `"/"` | `—` |
| `pages/Professional/Professional.jsx:78` | `button` | `خروج` | `{logout}` | `—` |
| `pages/Professional/Professional.jsx:78` | `Link` | `ثبت‌نام مراجع` | `"/signup"` | `—` |
| `pages/Professional/Professional.jsx:83` | `button` | `بررسی دوباره وضعیت` | `{()=>window.location.reload()}` | `—` |
| `pages/Professional/Professional.jsx:86` | `form` | `form` | `{submit}` | `—` |
| `pages/Professional/Professional.jsx:88` | `input` | `{key}` | `read only` | `read only` |
| `pages/Professional/Professional.jsx:92` | `input` | `"evidence"` | `container / native / delegated` | `—` |
| `pages/Professional/Professional.jsx:93` | `input` | `"accept"` | `container / native / delegated` | `—` |
| `pages/Professional/Professional.jsx:94` | `button` | `button` | `form submit` | `conditional` |
| `pages/Professional/Professional.jsx:98` | `Link` | `قبلاً درخواست داده‌ام، ورود و پیگیری` | `"/login"` | `—` |
