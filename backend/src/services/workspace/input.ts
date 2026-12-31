import {z} from "zod";
import {displaySettings,notificationSettings} from "./contract.js";
const id=z.int().positive().max(2147483647);
const version=z.int().nonnegative().optional();
const text=z.string().max(10000).optional();
const note={content:z.string().max(10000),version};
const disposition={appointmentId:id,status:z.enum(["completed","cancelled"]),cancelReason:z.string().max(2000).nullish()};
const exercise={appointmentId:id,id,version};
const action=<K extends string,T extends z.ZodType>(kind:K,row:T)=>z.strictObject({kind:z.literal(kind),row});
export const commandBatch=z.array(z.discriminatedUnion("kind",[
  action("notification",z.strictObject({id,isRead:z.boolean()})),
  action("notifications-read",z.strictObject({through:id})),
  action("preference",z.discriminatedUnion("key",[
    z.strictObject({key:z.literal("displaySettings"),value:displaySettings}),
    z.strictObject({key:z.literal("notificationSettings"),value:notificationSettings}),
    z.strictObject({key:z.enum(["notificationsEnabled","darkMode"]),value:z.boolean()})
  ])),
  action("profile",z.strictObject({firstName:z.string().min(1),lastName:text,email:text,phone:text,gender:text,birthDate:text,
    address:text,emergencyContact:text,emergencyRelation:text,occupation:text,education:text,
    reportedMedications:text,shareMedicationReport:z.boolean().optional()})),
  action("doctor-profile",z.strictObject({bio:z.string().max(3000)})),
  action("schedule",z.strictObject({availableDays:z.array(z.string()).max(7),availableTimes:z.array(z.string()).max(14),
    closedDates:z.array(z.string()).max(90).optional(),maxSessionHours:id.max(3).optional(),
    pricePerHour:id.optional(),breakHours:z.int().min(0).max(1).optional()})),
  action("status",z.strictObject(disposition)),action("resolve-no-show",z.strictObject(disposition)),
  action("link",z.strictObject({appointmentId:id,meetingLink:z.url({protocol:/^https$/})})),
  action("note",z.strictObject({appointmentId:id,...note})),
  action("patient-note",z.strictObject({patientId:id,...note})),
  action("review",z.strictObject({appointmentId:id,rating:id.max(5),comment:z.string().max(500).optional(),textConsentVersion:z.literal(1).optional()})),
  action("exercise-delete",z.strictObject(exercise)),action("exercise-review",z.strictObject(exercise)),
  action("exercise-progress",z.strictObject({...exercise,completed:z.boolean(),difficult:z.boolean().optional(),feedback:z.string().max(500).optional()})),
  action("exercise",z.strictObject({...exercise,id:id.optional(),title:z.string().min(1).max(200),
    type:z.enum(["daily","weekly","one-time","one_time"]),priority:z.enum(["low","medium","high"]),
    category:text.nullable(),icon:text.nullable(),description:text.nullable(),dueDate:text.nullable(),
    instructions:z.array(z.string().max(1000)).max(100).optional()}))
])).min(1).max(100);
export type CommandBatch=z.infer<typeof commandBatch>;
