# Appointment UI notes

[AGENTS.md](../../../AGENTS.md#appointment-and-payment-rules) defines the shared lifecycle, payment and authority rules. [T09 and T10 in the roadmap](../../../DEVELOPMENT_ROADMAP.md#6-prioritized-task-backlog) track the production contract.

- The patient wizard shows available slots using working hours and occupied confirmed intervals. It permits one to three consecutive hours and a minimum one-hour lead time. The backend revalidates on submission.
- The session UI uses the appointment’s meeting link in its eligible window. The clinician workspace derives a reminder for upcoming sessions without a link. Recording and real video integration remain open.
- Patient cancellation is available only for an owned confirmed appointment with strictly more than 24 hours remaining. Clinicians can cancel their own confirmed appointments before the start.
- From the scheduled end in Tehran wall time, the owning clinician can explicitly complete a confirmed appointment. The worker sends the first notice at end and a second notice when the one-hour grace period expires and the state becomes NO_SHOW. The dashboard displays the pending outcome during grace.
- A clinician can resolve a no-show as completed or cancelled without a time limit. Patients see that the outcome is pending and have no resolution controls. The clinician history displays the original schedule and recorded resolution time. Completed and cancelled are terminal. Passing the end never completes an appointment automatically.
- The workspace refreshes its scoped snapshot every 15 seconds. Stale actions are reconciled and only an accepted lifecycle request shows a success message. The two persisted notices are in-app appointment follow-ups. General reminder scheduling and external delivery remain future work. The [backend worker](../../../AGENTS.md#appointment-follow-up-worker) runs independently of the UI.
