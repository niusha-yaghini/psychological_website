import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Signup.module.css";
import { apiRequest } from "../../../services/api";

import face_emoji_1 from "../../../../public/images/SignUp_Login/face_emojies/face_emoji_1.png";
import face_emoji_2 from "../../../../public/images/SignUp_Login/face_emojies/face_emoji_2.png";
import face_emoji_3 from "../../../../public/images/SignUp_Login/face_emojies/face_emoji_3.png";
import face_emoji_4 from "../../../../public/images/SignUp_Login/face_emojies/face_emoji_4.png";
import face_emoji_5 from "../../../../public/images/SignUp_Login/face_emojies/face_emoji_5.png";

import welcome_background from "../../../../public/images/SignUp_Login/welcome_background3.png";
import before_questions from "../../../../public/images/SignUp_Login/before_questions2.png";

import clock from "../../../../public/images/SignUp_Login/clock.png";
import lock from "../../../../public/images/SignUp_Login/lock.png";
import purpose from "../../../../public/images/SignUp_Login/purpose.png";

const sliderImages = [face_emoji_1, face_emoji_2, face_emoji_3, face_emoji_4, face_emoji_5];
const types = { SINGLE: "single", MULTIPLE: "multi", SCALE: "slider" };

function toQuestion(record) {
  const options = Array.isArray(record.options) ? record.options : [];
  return {
    ...record,
    type: types[record.type],
    options,
    min: record.minValue,
    max: record.maxValue,
    images: options.map(({ label }, index) => ({ label, src: sliderImages[index] })),
  };
}

function Signup({ onComplete }) {
  const [validationError, setValidationError] = useState("");
  const [version, setVersion] = useState();
  const [questions, setQuestions] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [currentStep, setCurrentStep] = useState(-1);
  const [answers, setAnswers] = useState({});
  const [selectedOption, setSelectedOption] = useState(null);
  const [selectedMulti, setSelectedMulti] = useState([]);
  const [sliderValue, setSliderValue] = useState(5);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiRequest("/onboarding").then(({ data, version }) => {
      if (!Array.isArray(data)) throw new Error("Invalid questionnaire");
      if (active) { setVersion(version); setQuestions(data.map(toQuestion)); }
    }).catch(() => {
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const currentQuestion = questions?.[currentStep];
  const isLast = currentStep === (questions?.length ?? 0) - 1;

  const finishOnboarding = (finalAnswers) => {
    onComplete({ answers: finalAnswers, version });
    navigate("/signup/details");
  };

  const moveToNextQuestion = (updatedAnswers) => {
    setValidationError("");
    setAnswers(updatedAnswers);
    if (isLast) {
      finishOnboarding(updatedAnswers);
      return;
    }
    setCurrentStep((step) => step + 1);
    const next = questions[currentStep + 1];
    const saved = updatedAnswers[next.id];
    setSelectedOption(next.type === "single" ? saved ?? null : null);
    setSelectedMulti(next.type === "multi" ? saved ?? [] : []);
    setSliderValue(next.type === "slider" ? saved ?? next.max : 5);
  };

  const handleSkipQuestion = () => {
    const updatedAnswers = { ...answers };
    delete updatedAnswers[currentQuestion.id];
    moveToNextQuestion(updatedAnswers);
  };

  const skipAllButton = (
    <div className={styles.questionnaireToolbar}>
      <button
        type="button"
        className={styles.skipAllButton}
        onClick={() => finishOnboarding({})}
      >
        رد کردن همه سؤالات
      </button>
    </div>
  );

  // ===== صفحه خوش‌آمدگویی =====
  if (currentStep === -1) {
    return (
      <div className={styles.page} lang="fa" dir="rtl">
        <img src={welcome_background} className={styles.leftImage} alt="" />

        <header className={styles.header}>
          <div className={styles.logo}>روان کوک</div>
          {skipAllButton}
        </header>

        <main className={styles.container}>
          <div className={styles.containerTitle}>
            <img
              src={before_questions}
              className={styles.beforeQuestions}
              alt=""
            />

            <h1>قبل از شروع، چند کلمه با شما</h1>
          </div>
          <p>
            پاسخ به پرسش‌ها اختیاری است. می‌توانید هر سؤال یا همه را رد کنید.
            در مرحله ساخت حساب، درباره ذخیره پاسخ‌های خود تصمیم می‌گیرید.
          </p>

          <div className={styles.features}>
            <div className={styles.feature}>
              <div>
                <img src={purpose} className={styles.featureimg} alt="" />
                <strong>چند سوال ساده</strong>
                <small>برای شناخت بهتر شما</small>
              </div>
            </div>

            <div className={styles.feature}>
              <div>
                <img src={lock} className={styles.featureimg} alt="" />
                <strong>انتخاب با شماست</strong>
                <small>ذخیره پاسخ‌ها اختیاری است</small>
              </div>
            </div>

            <div className={styles.feature}>
              <div>
                <img src={clock} className={styles.featureimg} alt="" />
                <strong>۳ تا ۵ دقیقه</strong>
                <small>زمان مورد نیاز</small>
              </div>
            </div>
          </div>
          <div className={styles.welcomeActions}>
            <button className={styles.button} disabled={!questions?.length} onClick={() => { setSliderValue(questions[0].max ?? 5); setCurrentStep(0); }}>
              شروع پاسخ به سوالات
            </button>
            {!(import.meta.env.DEV && import.meta.env.VITE_DEMO==="true") && <Link className={styles.skipAllButton} to="/professional">ثبت‌نام روان‌شناس</Link>}
            {loadError ? (
              <>
                <p role="alert">دریافت پرسش‌نامه امکان‌پذیر نیست.</p>
                <button type="button" className={styles.skipAllButton} onClick={() => {
                  setLoadError(false);
                  setAttempt((value) => value + 1);
                }}>تلاش دوباره</button>
              </>
            ) : !questions ? (
              <p role="status">در حال دریافت پرسش‌نامه…</p>
            ) : !questions.length && <p>پرسش‌نامه‌ای برای نمایش وجود ندارد.</p>}
          </div>
        </main>
      </div>
    );
  }

  const handleNext = () => {
    const questionId = currentQuestion.id;
    let answer = null;

    if (currentQuestion.type === "single") answer = selectedOption;
    if (currentQuestion.type === "multi") answer = selectedMulti;
    if (currentQuestion.type === "slider") answer = sliderValue;

    if (answer === null || (Array.isArray(answer) && answer.length === 0)) {
      setValidationError(
        "لطفاً یک گزینه انتخاب کنید یا از گزینه «رد کردن سؤال» استفاده کنید.",
      );
      return;
    }

    moveToNextQuestion({ ...answers, [questionId]: answer });
  };

  const handlePrev = () => {
    setValidationError("");
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      const prevAnswer = answers[questions[currentStep - 1].id];
      const prevQuestion = questions[currentStep - 1];
      if (prevQuestion.type === "single") {
        setSelectedOption(prevAnswer || null);
      } else if (prevQuestion.type === "multi") {
        setSelectedMulti(prevAnswer || []);
      } else if (prevQuestion.type === "slider") {
        setSliderValue(prevAnswer ?? prevQuestion.max ?? 5);
      }
    }
  };

  return (
    <div className={styles.onboardingContainer} lang="fa" dir="rtl">
      {skipAllButton}
      {/* Progress Bar */}
      <div className={styles.progressWrapper}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{
              width: `${((currentStep + 1) / questions.length) * 100}%`,
            }}
          />
        </div>
        <span className={styles.progressText}>
          {currentStep + 1} از {questions.length}
        </span>
      </div>

      {/* Question Card */}
      <div className={styles.questionCard}>
        <div className={styles.questionHeader}>
          <h2 className={styles.questionTitle}>{currentQuestion.title}</h2>
          <p className={styles.questionSubtitle}>{currentQuestion.subtitle}</p>
        </div>

        <div className={styles.optionsContainer}>
          {/* Single Select */}
          {currentQuestion.type === "single" && (
            <div className={styles.optionsGrid}>
              {currentQuestion.options.map((opt) => (
                <button
                  key={opt.id}
                  className={`${styles.optionCard} ${
                    selectedOption === opt.id ? styles.selected : ""
                  }`}
                  onClick={() => setSelectedOption(opt.id)}
                >
                  <span className={styles.optionEmoji}>{opt.emoji}</span>
                  <span className={styles.optionLabel}>{opt.label}</span>
                  {selectedOption === opt.id && (
                    <span className={styles.optionCheck}>✓</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Multi Select */}
          {currentQuestion.type === "multi" && (
            <div className={styles.optionsGrid}>
              {currentQuestion.options.map((opt) => (
                <button
                  key={opt.id}
                  className={`${styles.optionCard} ${
                    selectedMulti.includes(opt.id) ? styles.selected : ""
                  }`}
                  onClick={() => {
                    if (selectedMulti.includes(opt.id)) {
                      setSelectedMulti(
                        selectedMulti.filter((id) => id !== opt.id),
                      );
                    } else {
                      setSelectedMulti([...selectedMulti, opt.id]);
                    }
                  }}
                >
                  <span className={styles.optionEmoji}>{opt.emoji}</span>
                  <span className={styles.optionLabel}>{opt.label}</span>
                  {selectedMulti.includes(opt.id) && (
                    <span className={styles.optionCheck}>✓</span>
                  )}
                </button>
              ))}
              <p className={styles.multiHint}>
                * می‌تونی چند گزینه رو انتخاب کنی
              </p>
            </div>
          )}

          {/* Slider */}
          {currentQuestion.type === "slider" && (
            <div className={styles.sliderContainer}>
              <div className={styles.sliderEmojis}>
                {currentQuestion.images.map((img, i) => {
                  const value = i + 1;
                  return (
                    <div
                      key={i}
                      className={`${styles.sliderEmojiWrapper} ${
                        sliderValue >= value ? styles.active : ""
                      }`}
                      onClick={() => setSliderValue(value)}
                    >
                      <img
                        src={img.src}
                        alt={img.label}
                        className={styles.sliderImage}
                      />
                      <span className={styles.sliderEmojiLabel}>
                        {img.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {!currentQuestion.images.length && <output>{sliderValue.toLocaleString("fa-IR")}</output>}
              <div className={styles.sliderTrackWrapper}>
                <input
                  aria-label={currentQuestion.title} type="range"
                  min={currentQuestion.min}
                  max={currentQuestion.max}
                  value={sliderValue}
                  onChange={(e) => setSliderValue(parseInt(e.target.value))}
                  className={styles.sliderInput}
                  style={{
                    background: `linear-gradient(to right, #e8e0d8 0%, #e8e0d8 ${
                      100 -
                      ((sliderValue - currentQuestion.min) / (currentQuestion.max - currentQuestion.min)) * 100
                    }%, #2d7d6e ${
                      100 -
                      ((sliderValue - currentQuestion.min) / (currentQuestion.max - currentQuestion.min)) * 100
                    }%, #2d7d6e 100%)`,
                  }}
                />
              </div>

              <div className={styles.sliderLabels}>
                <span>کمترین تأثیر</span>
                <span>بیشترین تأثیر</span>
              </div>
            </div>
          )}
        </div>

        {validationError && <p role="alert">{validationError}</p>}
        {/* Navigation Buttons */}
        <div className={styles.navigationButtons}>
          <button
            onClick={handlePrev}
            className={`${styles.btnNav} ${styles.btnPrev}`}
            disabled={currentStep === 0}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 5L16 12L9 19"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            قبلی
          </button>
          <div className={styles.questionActions}>
            <button
              type="button"
              onClick={handleSkipQuestion}
              className={styles.skipQuestionButton}
            >
              رد کردن این سؤال
            </button>
            <button
              onClick={handleNext}
              className={`${styles.btnNav} ${styles.btnNext}`}
            >
              {isLast ? "ادامه و ثبت پاسخ‌ها" : "بعدی"}
              {!isLast && (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 19L8 12L15 5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className={styles.decorativeCircle1} />
      <div className={styles.decorativeCircle2} />
      <div className={styles.decorativeCircle3} />
    </div>
  );
}

Signup.propTypes = {
  onComplete: PropTypes.func.isRequired,
};

export default Signup;
