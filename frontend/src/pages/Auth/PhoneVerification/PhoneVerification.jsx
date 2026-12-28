import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import styles from "../Login/Login.module.css";

import logo from "../../../../public/images/logo/logo2.png";
import loginback from "../../../../public/images/SignUp_Login/loginback.png";

function normalizeDigits(value) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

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
  const [phone, setPhone] = useState(normalizeDigits(initialPhone).replace(/\D/g, ""));
  const [username, setUsername] = useState("");
  const [step, setStep] = useState("phone");
  const [code, setCode] = useState(Array(6).fill(""));
  const [timer, setTimer] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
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
      setError(error.message || "در حال حاضر امکان ارسال کد وجود ندارد.");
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
        ...(isSignup && { username: username.trim(), ...(storeAnswers && { answers, version, storeAnswers: true }) }),
      });
    } catch (error) {
      setError(error.message || "تأیید شماره با خطا مواجه شد.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.verificationContainer} lang="fa" dir="rtl">
      <div className={styles.verificationWrapper}>
        <div className={styles.verificationCard}>
          <div className={styles.verificationFormSide}>
            <div className={styles.verificationLogo}>
              <Link to="/" className={styles.backToHome}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 12H21M3 12L10 5M3 12L10 19"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>بازگشت به صفحه اصلی</span>
              </Link>
              <img src={logo} alt="لوگو" className={styles.logoImage} />
            </div>

            {step === "phone" ? (
              <form
                className={styles.verificationForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  void requestCode();
                }}
              >
                <div className={styles.formHeader}>
                  <h2 className={styles.formTitle}>
                    {professional ? "تأیید موبایل روان‌شناس" : isSignup ? "ساخت حساب کاربری" : "ورود به حساب کاربری"}
                  </h2>
                  <p className={styles.formSubtitle}>
                    {isSignup
                      ? "برای ساخت حساب، اطلاعات زیر را وارد کنید."
                      : "شماره موبایل خود را وارد کنید."}
                  </p>
                </div>

                {isSignup && Object.keys(answers ?? {}).length > 0 &&
                  <label className={styles.answerChoice}>
                    <input type="checkbox" checked={storeAnswers} onChange={e => setStoreAnswers(e.target.checked)}/>
                    می‌خواهم پاسخ‌های پرسش‌نامه در حسابم ذخیره شود. در صورت انتخاب نکردن، حساب بدون ارسال پاسخ‌ها ساخته می‌شود.
                  </label>}
                {isSignup && (
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel} htmlFor="auth-username">
                      نام کاربری
                    </label>
                    <div className={styles.phoneInputWrapper}>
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

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel} htmlFor="auth-phone">
                    شماره موبایل
                  </label>
                  <div
                    className={`${styles.phoneInputWrapper} ${error ? styles.error : ""}`}
                  >
                    <span className={styles.phonePrefix}>+۹۸</span>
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
                  </div>
                </div>

                {error && (
                  <p className={styles.errorMessage} role="alert">{error}</p>
                )}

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
                        : "بررسی شماره"}
                  </span>
                  <span aria-hidden="true">←</span>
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
                {professional ? <button type="button" className={styles.btnBack} onClick={props.onEdit}>ویرایش درخواست</button> : <Link to={isSignup ? "/login" : "/signup"} className={styles.btnBack}>
                  {isSignup ? "رفتن به صفحه ورود" : "ساخت حساب کاربری"}
                </Link>}
              </form>
            ) : (
              <>
                <div className={styles.formHeader}>
                  <h2 className={styles.formTitle}>کد تأیید</h2>
                  <p className={styles.formSubtitle}>
                    کد ۶ رقمی ارسال‌شده به{" "}
                    <strong className={styles.phoneHighlight}>
                      ۰{cleanPhone}
                    </strong>{" "}
                    را وارد کنید.
                  </p>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>کد تأیید</label>
                  <div className={styles.codeContainer}>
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
                        <span className={styles.errorIcon}>⚠️</span>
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
                    <>
                      <span className={styles.spinner} /> در حال تأیید...
                    </>
                  ) : (
                    <>
                      <span>
                        {professional ? "تأیید و ارسال درخواست" : isSignup ? "تأیید و ساخت حساب" : "تأیید و ورود به پنل"}
                      </span>
                      <span aria-hidden="true">←</span>
                    </>
                  )}
                </button>

                <div className={styles.codeActions}>
                  {timer > 0 ? (
                    <p className={styles.timerText}>
                      ارسال مجدد تا <strong>{timer}</strong> ثانیه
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
                    تغییر شماره
                  </button>
                </div>
              </>
            )}
          </div>

          <div className={styles.verificationImageSide}>
            <div className={styles.imageWrapper}>
              <img
                src={loginback}
                alt="ورود به حساب"
                className={styles.heroImage}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

if (import.meta.env.DEV) {
  PhoneVerification.propTypes = {
    mode: PropTypes.oneOf(["login", "signup","professional"]),
    onEdit: PropTypes.func,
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
