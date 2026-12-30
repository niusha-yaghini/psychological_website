import PropTypes from "prop-types";

export const patientShape = PropTypes.shape({
  id: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  phone: PropTypes.string,
});

export const doctorShape = PropTypes.shape({
  id: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  pricePerHour: PropTypes.number.isRequired,
  closedDates: PropTypes.arrayOf(PropTypes.string),
  availableDays: PropTypes.arrayOf(PropTypes.string).isRequired,
  availableTimes: PropTypes.arrayOf(PropTypes.string).isRequired,
});

export const exerciseShape = PropTypes.shape({
  id: PropTypes.number.isRequired,
  title: PropTypes.string.isRequired,
  completed: PropTypes.bool,
  progress: PropTypes.number,
});

const scheduleFields = {
  doctorId: PropTypes.number.isRequired,
  status: PropTypes.string.isRequired,
  date: PropTypes.string.isRequired,
  time: PropTypes.string.isRequired,
  hours: PropTypes.arrayOf(PropTypes.string),
};

export const bookingSlotShape = PropTypes.shape({
  ...scheduleFields,
  ownBooking: PropTypes.bool.isRequired,
});

export const appointmentShape = PropTypes.shape({
  clinicStartMs: PropTypes.number.isRequired,
  clinicEndMs: PropTypes.number.isRequired,
  resolvedAt: PropTypes.string,
  legacyStatus: PropTypes.string,
  ...scheduleFields,
  id: PropTypes.number.isRequired,
  patientId: PropTypes.number.isRequired,
  exercises: PropTypes.arrayOf(exerciseShape),
});

export const notificationShape = PropTypes.shape({
  id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  recipientId: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  isRead: PropTypes.bool.isRequired,
});

export const patientProfileShape = PropTypes.shape({
  formData: PropTypes.shape({
    firstName: PropTypes.string.isRequired,
    lastName: PropTypes.string.isRequired,
    phone: PropTypes.string,
  }).isRequired,
  userStats: PropTypes.shape({ joinDate: PropTypes.string }).isRequired,
  medicationHistory: PropTypes.arrayOf(PropTypes.object),
  medicalInfo: PropTypes.shape({ doctors: PropTypes.string, medications: PropTypes.string }).isRequired,
});
