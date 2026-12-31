import { createContext } from "react";
export const PanelPages=createContext(null);
function merge(previous=[],next=[],key="id"){
  const rows=new Map(previous.map(row=>[row[key],row]));
  for(const row of next){
    const prior=rows.get(row[key]);
    rows.set(row[key],prior&&row.exercises?{...row,exercises:merge(prior.exercises,row.exercises)}:row);
  }
  return [...rows.values()];
}
export function appendPage(current,page){
  const result={...current,...page};
  for(const field of ["appointments","notifications","doctors","patients","exerciseGroups"]){
    if(page[field])result[field]=merge(current[field],page[field],field==="exerciseGroups"?"appointmentId":"id");
  }
  if(page.appointments)result.appointments=result.appointments.map(a=>a.status==="no_show"?{...a,status:"no-show"}:a);
  return result;
}
