export const questionnaire = {
  "id": 1,
  "title": "پرسشنامه اولیه ثبت‌نام",
  "version": 1,
  "isActive": true
};

export const questions = [
  {
    "seedId": 1,
    "order": 1,
    "title": "به خاطر چی اینجایی؟",
    "subtitle": "چه چیزی باعث شد امروز به فکر شروع درمان بیوفتی؟",
    "type": "SINGLE",
    "options": [
      {
        "id": "anxiety",
        "label": "اضطراب و نگرانی بیش از حد"
      },
      {
        "id": "depression",
        "label": "احساس غم و افسردگی"
      },
      {
        "id": "relationship",
        "label": "مشکلات ارتباطی با دیگران"
      },
      {
        "id": "stress",
        "label": "استرس شغلی یا تحصیلی"
      },
      {
        "id": "growth",
        "label": "فقط میخوام خودم رو بهتر بشناسم"
      },
      {
        "id": "other",
        "label": "مورد دیگه"
      }
    ],
    "minValue": null,
    "maxValue": null,
    "questionnaireId": 1
  },
  {
    "seedId": 2,
    "order": 2,
    "title": "چقدر روی زندگی‌ات تأثیر گذاشته؟",
    "subtitle": "از ۱ تا ۵، این مشکل چقدر کار، تحصیل یا روابطت رو تحت تأثیر قرار داده؟",
    "type": "SCALE",
    "options": [
      {
        "value": 1,
        "label": "خیلی کم"
      },
      {
        "value": 2,
        "label": "کم"
      },
      {
        "value": 3,
        "label": "متوسط"
      },
      {
        "value": 4,
        "label": "زیاد"
      },
      {
        "value": 5,
        "label": "خیلی زیاد"
      }
    ],
    "minValue": 1,
    "maxValue": 5,
    "questionnaireId": 1
  },
  {
    "seedId": 3,
    "order": 3,
    "title": "تجربه قبلی داری؟",
    "subtitle": "آیا قبلاً تجربه مشاوره یا درمان روانشناسی داشتی؟",
    "type": "SINGLE",
    "options": [
      {
        "id": "never",
        "label": "نه، اولین بارمه"
      },
      {
        "id": "short",
        "label": "بله، یک بار کوتاه مدت"
      },
      {
        "id": "medium",
        "label": "بله، چند جلسه"
      },
      {
        "id": "long",
        "label": "بله، درمان بلندمدت"
      }
    ],
    "minValue": null,
    "maxValue": null,
    "questionnaireId": 1
  },
  {
    "seedId": 4,
    "order": 4,
    "title": "چند نفر رو در کنار خودت داری؟",
    "subtitle": "چند نفر رو میشناسی که میتونی راحت باهاشون درد و دل کنی؟",
    "type": "SINGLE",
    "options": [
      {
        "id": "none",
        "label": "هیچکس"
      },
      {
        "id": "one",
        "label": "یک نفر"
      },
      {
        "id": "two_three",
        "label": "دو یا سه نفر"
      },
      {
        "id": "many",
        "label": "گروه حمایتی بزرگ"
      }
    ],
    "minValue": null,
    "maxValue": null,
    "questionnaireId": 1
  },
  {
    "seedId": 5,
    "order": 5,
    "title": "اولویت در جلسه اول؟",
    "subtitle": "انتظار داری دکتر در اولین جلسه بیشتر روی چه چیزی تمرکز کنه؟",
    "type": "MULTIPLE",
    "options": [
      {
        "id": "listening",
        "label": "گوش دادن و درک عمیق"
      },
      {
        "id": "solution",
        "label": "ارائه راهکار و تکنیک"
      },
      {
        "id": "diagnosis",
        "label": "تشخیص دقیق مشکل"
      },
      {
        "id": "safety",
        "label": "ایجاد احساس امنیت و اعتماد"
      }
    ],
    "minValue": null,
    "maxValue": null,
    "questionnaireId": 1
  }
] satisfies Array<{
  questionnaireId: number;
  seedId: number;
  order: number;
  title: string;
  subtitle: string;
  type: "SINGLE" | "SCALE" | "MULTIPLE";
  options: ({ id: string; label: string } | { value: number; label: string })[];
  minValue: number | null;
  maxValue: number | null;
}>;
