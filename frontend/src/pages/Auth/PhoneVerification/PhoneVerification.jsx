import { openHelp } from "../../../components/Help/content";
import PropTypes from "prop-types";
import { useLocation } from "react-router-dom";
import { doctorReturn } from "../../Landing/doctorPaths";
import { useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiSmartphone, FiUser, FiEdit2 } from "react-icons/fi";
import AuthLayout, { AccountLinks, AuthHeading } from "../AuthLayout";
import styles from "../Login/Login.module.css";
import { toEnglishDigits as normalizeDigits, toPersianDigits } from "../../../utils/digits";

function PhoneVerification(props) {
  const {
    mode = "login",
    initialPhone = "",
    onRequestCode,
    onVerified,
    answers, version,
  } = props;
  const demoLogin = import.meta.env.DEV && props.onDemoLogin;
  const professional = mode === "professional";
  const isSignup = mode === "signup";
  const booking = doctorReturn(useLocation().search);
  const [phone, setPhone] = useState(normalizeDigits(initialPhone).replace(/\D/g, ""));
  const [username, setUsername] = useState("");
  const [step, setStep] = useState("phone");
  const [code, setCode] = useState(Array(6).fill(""));
  const [timer, setTimer] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [terms,setTerms]=useState(false);
  const [storeAnswers, setStoreAnswers] = useState(false);
  const canVerify = Boolean(onRequestCode && onVerified);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const intervalId = window.setInterval(() => {
      setTimer((current) => Math.max(current - 1, 0));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [timer]);

  useEffect(() => {
    setPhone(normalizeDigits(initialPhone).replace(/\D/g, ""));
  }, [initialPhone]);

  const cleanPhone = phone.replace(/\D/g, "");
  const isCodeComplete = code.every(Boolean);

  const formatPhoneNumber = (value) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 10);
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6)
      return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
  };

  const validateForm = () => {
    if (cleanPhone.length !== 10 || cleanPhone[0] !== "9") {
      setError("شماره موبایل معتبر وارد کنید. (مثال: ۹۱۲۳۴۵۶۷۸۹)");
      return false;
    }
    if ((isSignup || professional) && !terms) {
      setError("برای ایجاد حساب، شرایط استفاده و سن را تأیید کنید.");
      return false;
    }
    if (isSignup && !username.trim()) {
      setError("لطفاً نام کاربری خود را وارد کنید.");
      return false;
    }
    return true;
  };

  const requestCode = async () => {
    if (isLoading) return;
    setError("");
    if (!validateForm()) return;
    if (import.meta.env.DEV && demoLogin) {
      setIsLoading(true);
      try {
        await demoLogin(cleanPhone);
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : "";
        setError(/[\u0600-\u06ff]/.test(message)
          ? message
          : "ارتباط با سرور نمایشی برقرار نشد.");
      } finally {
        setIsLoading(false);
      }
      return;
    }
    if (!canVerify) {
      setError("تأیید شماره موبایل در حال حاضر در دسترس نیست.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await onRequestCode(cleanPhone);
      if (result === false || result?.exists === false) {
        setError("امکان ادامه با این شماره وجود ندارد.");
        return;
      }
      setStep("code");
      setCode(Array(6).fill(""));
      setTimer(90);
      window.setTimeout(() => inputRefs.current[0]?.focus(), 0);
    } catch (error) {
      setError(error.code === "LOCAL_ADMIN_LOGIN"
        ? <>{error.message} <a href="/admin">ورود به مدیریت</a></>
        : error.message || "در حال حاضر امکان ارسال کد وجود ندارد.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeChange = (index, value) => {
    const digits = normalizeDigits(value).replace(/\D/g, "");
    if (!digits) {
      setCode((current) =>
        current.map((digit, i) => (i === index ? "" : digit)),
      );
      return;
    }

    if (digits.length > 1) {
      const pasted = digits.slice(0, 6).split("");
      setCode((current) => current.map((digit, i) => pasted[i] ?? digit));
      inputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
      return;
    }

    setCode((current) =>
      current.map((digit, i) => (i === index ? digits : digit)),
    );
    if (index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Enter" && isCodeComplete && !isLoading) { event.preventDefault(); void verifyCode(); return; }
    if (event.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index < 5) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
    if (event.key === "ArrowRight" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = normalizeDigits(event.clipboardData.getData("text"))
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    setCode(pasted.split("").concat(Array(6).fill("")).slice(0, 6));
    inputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const verifyCode = async () => {
    if (isLoading) return;
    setError("");
    if (!isCodeComplete) {
      setError("لطفاً کد ۶ رقمی را کامل وارد کنید.");
      return;
    }
    if (!canVerify) return;

    setIsLoading(true);
    try {
      await onVerified({
        phone: cleanPhone,
        code: code.join(""),
        ...((isSignup || professional) && {adultTermsVersion:1}),
        ...(isSignup && { username: username.trim(), ...(storeAnswers && { answers, version, storeAnswers: true }) }),
      });
    } catch (error) {
      setError(error.message || "تأیید شماره با خطا مواجه شد.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      {step === "phone" ? (
        <form
          className={styles.verificationForm}
          onSubmit={(event) => {
            event.preventDefault();
            void requestCode();
          }}
        >
          <AuthHeading description={
            demoLogin ? "شماره موبایل آزمایشی را وارد کنید." :
            isSignup ? "برای رزرو و مدیریت جلسات، حساب کاربری بسازید." :
            professional ? "برای ادامهٔ درخواست، شماره موبایل خود را تأیید کنید." :
            "شماره موبایلتان را وارد کنید تا کد ورود را دریافت کنید."
          }>
            {professional ? "تأیید موبایل روان‌شناس" : <>{isSignup ? "ثبت‌نام در" : "ورود به"} <em>روان‌کوک</em></>}
          </AuthHeading>
          {props.progress}

          {isSignup && Object.keys(answers ?? {}).length > 0 &&
            <label className={styles.answerChoice}>
              <input type="checkbox" checked={storeAnswers} onChange={e => setStoreAnswers(e.target.checked)}/>
              می‌خواهم پاسخ‌های پرسش‌نامه در حسابم ذخیره شود. در صورت انتخاب نکردن، حساب بدون ارسال پاسخ‌ها ساخته می‌شود.
            </label>}
          {isSignup && (
            <div>
              <label className={styles.inputLabel} htmlFor="auth-username">
                نام کاربری
              </label>
              <div className={styles.usernameWrapper}>
                <FiUser aria-hidden="true"/>
                <input
                  id="auth-username"
                  type="text"
                  className={`${styles.phoneInput} ${styles.usernameInput}`}
                  placeholder="نام کاربری خود را وارد کنید"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username" maxLength={75}
                  dir="rtl"
                  aria-required="true"
                />
              </div>
            </div>
          )}

          <div>
            <label className={styles.inputLabel} htmlFor="auth-phone">
              شماره موبایل
            </label>
            <div
              className={`${styles.phoneInputWrapper} ${error ? styles.error : ""}`}
            >
              <span dir="ltr" className={styles.phonePrefix}>+۹۸</span>
              <input
                id="auth-phone"
                type="tel"
                inputMode="numeric"
                aria-required="true"
                className={styles.phoneInput}
                placeholder="۹۱۲ ۳۴۵ ۶۷۸۹"
                value={formatPhoneNumber(phone)}
                onChange={(event) =>
                  setPhone(
                    normalizeDigits(event.target.value).replace(/\D/g, "").replace(/^(?:0098|98|0)(?=9)/, "").slice(0, 10),
                  )
                }
                maxLength={18}
                autoComplete="tel-national"
                dir="ltr"
              />
              <FiSmartphone aria-hidden="true"/>
            </div>
          </div>

          {error && (
            <p className={styles.errorMessage} role="alert">{error}</p>
          )}

          {(isSignup || professional) && <div style={{lineHeight:2,marginBlock:"12px"}}>
            <label><input id="adult-terms" type="checkbox" checked={terms} onChange={e=>setTerms(e.target.checked)}/> ۱۸ سال یا بیشتر دارم و شرایط استفادهٔ نسخهٔ ۱ را می‌پذیرم.</label>
            <button type="button" style={{color:"#146459",textDecoration:"underline"}} onClick={()=>openHelp("privacy")}>مطالعهٔ شرایط و حریم خصوصی</button>
          </div>}
          <button
            type="submit"
            className={styles.btnVerification}
            disabled={isLoading}
          >
            <span>
              {isLoading
                ? "در حال بررسی..."
                : demoLogin
                  ? "ورود نمایشی"
                : isSignup
                  ? "ادامه و تأیید شماره"
                  : "دریافت کد تأیید"}
            </span>
            <FiArrowLeft aria-hidden="true"/>
          </button>
          {import.meta.env.DEV && demoLogin && (
            <>
              <p className={styles.termsText}>
                ورود نمایشی فقط در محیط توسعه فعال است. پیامکی ارسال نمی‌شود.
              </p>
            </>
          )}
          {!canVerify && !demoLogin && (
            <p className={styles.termsText}>
              ارسال کد و تأیید شماره هنوز فعال نیست.
            </p>
          )}
          {!professional && !isSignup&&<button type="button" className={styles.btnBack} onClick={()=>openHelp("phone")}>به شمارهٔ قبلی دسترسی ندارم</button>}
          {professional ? <button type="button" className={styles.btnBack} onClick={props.onEdit}>ویرایش درخواست</button> : <AccountLinks signup={isSignup} />}
        </form>
      ) : (
        <>
          <AuthHeading description={
            <>کد ۶ رقمی ارسال‌شده به <bdi className={styles.phoneHighlight} dir="ltr">۰{toPersianDigits(cleanPhone)}</bdi> را وارد کنید.</>
          }>
            تأیید شماره موبایل
          </AuthHeading>
          {props.progress}

          <div>
            <span className={styles.inputLabel}>کد تأیید</span>
            <div>
              <div className={styles.codeInputs}>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <input
                    key={index}
                    ref={(element) =>
                      (inputRefs.current[index] = element)
                    }
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    className={styles.codeBox}
                    aria-label={`رقم ${index + 1} کد تأیید`}
                    maxLength={index === 0 ? 6 : 1}
                    value={code[index]}
                    onChange={(event) =>
                      handleCodeChange(index, event.target.value)
                    }
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    onPaste={handlePaste}
                    onFocus={(event) => event.target.select()}
                  />
                ))}
              </div>
              {error && (
                <div className={styles.errorMessage} role="alert">
                  {error}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={verifyCode}
            className={styles.btnVerification}
            disabled={isLoading || !isCodeComplete}
          >
            {isLoading ? (
              "در حال تأیید…"
            ) : (
              <>
                <span>
                  {professional ? "تأیید و ارسال درخواست" : isSignup ? "تأیید و ساخت حساب" :
                    booking ? "تأیید و ادامهٔ رزرو" : "تأیید و ورود به پنل"}
                </span>
                <FiArrowLeft aria-hidden="true"/>
              </>
            )}
          </button>

          <div className={styles.codeActions}>
            {timer > 0 ? (
              <p className={styles.timerText}>
                ارسال مجدد تا <strong>{toPersianDigits(timer)}</strong> ثانیه
              </p>
            ) : (
              <button
                type="button"
                onClick={requestCode}
                className={styles.btnResend}
                disabled={isLoading}
              >
                ارسال مجدد کد
              </button>
            )}
            <button
              type="button"
              className={styles.btnBack}
              onClick={() => {
                setStep("phone");
                setCode(Array(6).fill(""));
                setError("");
              }}
            >
              <FiEdit2 aria-hidden="true"/> تغییر شماره
            </button>
          </div>
        </>
      )}
    </AuthLayout>
  );
}

if (import.meta.env.DEV) {
  PhoneVerification.propTypes = {
    mode: PropTypes.oneOf(["login", "signup","professional"]),
    onEdit: PropTypes.func,
    progress: PropTypes.node,
    initialPhone: PropTypes.string,
    onRequestCode: PropTypes.func,
    onVerified: PropTypes.func,
    version: PropTypes.number,
    answers: PropTypes.objectOf(
      PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.arrayOf(PropTypes.string)]),
    ),
    onDemoLogin: PropTypes.func,
  };
}

export default PhoneVerification;
