import { users } from "./identities.js";

export const patientSettings = {
  "notificationSettings": {
    "sessionReminder": {
      "enabled": true,
      "method": "sms",
      "timing": 2
    },
    "exerciseReminder": {
      "enabled": true,
      "method": "sms"
    },
    "therapistMessages": {
      "enabled": true,
      "method": "sms"
    },
    "weeklyReport": {
      "enabled": false,
      "method": "email"
    }
  },
  "notificationsEnabled": true,
  "darkMode": false,
  "sessionReminders": true,
  "privacySettings": {
    "shareMedicalInfo": true,
    "shareProgress": true
  },
  "displaySettings": {
    "darkMode": false,
    "showReadNotifications": true,
    "language": "fa"
  }
};

export const doctorSettings = {
  "notificationsEnabled": true,
  "darkMode": false,
  "sessionReminders": true,
  "displaySettings": {
    "darkMode": false,
    "language": "fa"
  }
};

export const settings = users.map(({ role, profileId }) => ({
  role,
  profileId,
  values: role === "doctor" ? doctorSettings : patientSettings,
}));
