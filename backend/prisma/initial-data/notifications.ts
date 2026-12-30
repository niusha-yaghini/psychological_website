type InitialNotification = {
  id: number;
  patientId: number;
  appointmentId?: number;
  type: string;
  title: string;
  message: string;
  action?: string;
  date: string;
  isRead: boolean;
};

export const notifications: InitialNotification[] = [
  {
    "id": 1,
    "type": "system",
    "title": "اطلاع‌رسانی بایگانی‌شده",
    "message": "این اطلاع‌رسانی قدیمی پیوند قابل تأییدی به یک نوبت ندارد.",
    "isRead": false,
    "date": "۱۴۰۵/۰۵/۲۴",
    "patientId": 1
  },
  {
    "id": 2,
    "type": "system",
    "title": "اطلاع‌رسانی بایگانی‌شده",
    "message": "این اطلاع‌رسانی قدیمی پیوند قابل تأییدی به یک نوبت ندارد.",
    "isRead": false,
    "date": "۱۴۰۵/۰۵/۲۴",
    "patientId": 1
  },
  {
    "id": 3,
    "type": "system",
    "title": "اطلاع‌رسانی بایگانی‌شده",
    "message": "این اطلاع‌رسانی قدیمی پیوند قابل تأییدی به یک نوبت ندارد.",
    "isRead": false,
    "date": "۱۴۰۵/۰۵/۲۴",
    "patientId": 1
  },
  {
    "id": 4,
    "type": "system",
    "title": "اطلاع‌رسانی بایگانی‌شده",
    "message": "این اطلاع‌رسانی قدیمی پیوند قابل تأییدی به یک نوبت ندارد.",
    "isRead": true,
    "date": "۱۴۰۵/۰۵/۲۳",
    "patientId": 1
  },
  {
    "id": 5,
    "type": "system",
    "title": "اطلاع‌رسانی بایگانی‌شده",
    "message": "این اطلاع‌رسانی قدیمی پیوند قابل تأییدی به یک نوبت ندارد.",
    "isRead": true,
    "date": "۱۴۰۵/۰۵/۲۳",
    "patientId": 1
  },
  {
    "id": 6,
    "type": "system",
    "title": "زمان جلسات هفتگی",
    "message": "زمان جلسات هفتگی شما فرا رسیده است. آیا مایل به رزرو جلسه جدید هستید؟",
    "isRead": true,
    "date": "۱۴۰۵/۰۵/۲۲",
    "action": "رزرو جلسه",
    "patientId": 1
  },
  {
    "id": 7,
    "type": "system",
    "title": "اطلاع‌رسانی بایگانی‌شده",
    "message": "این اطلاع‌رسانی قدیمی پیوند قابل تأییدی به یک نوبت ندارد.",
    "isRead": true,
    "date": "۱۴۰۵/۰۵/۲۲",
    "patientId": 1
  }
];
