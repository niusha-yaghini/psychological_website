import test from "node:test";
import assert from "node:assert/strict";
import {appointmentCommands} from "../src/demo/workspaceCommands.js";
import {appendPage} from "../src/services/panelPages.js";
import {clinicWallTime,serverInstant,syncServerTime} from "../src/demo/appointmentLifecycle.js";

test("booking UI submits only reviewed command fields",()=>{
  const old={id:4,exercises:[]};
  const next={...old,review:{rating:5,comment:"test",textConsentVersion:1,isApproved:true,doctorId:999},
    exercises:[{title:"test",type:"weekly",priority:"medium",assignedBy:"hidden"}]};
  assert.deepEqual(JSON.parse(JSON.stringify(appointmentCommands([old],[next]))),[
    {kind:"review",row:{appointmentId:4,rating:5,comment:"test",textConsentVersion:1}},
    {kind:"exercise",row:{appointmentId:4,title:"test",type:"weekly",priority:"medium"}}
  ]);
});
test("overlapping visit and exercise pages merge without duplicating data or losing exercises",()=>{
  const base={appointments:[{id:8,exercises:[{id:22}]}]};
  const second={appointments:[{id:8,exercises:[{id:21}]},{id:4,status:"no_show"}]};
  const result=appendPage(appendPage(base,second),second);
  assert.deepEqual(result.appointments,[{id:8,exercises:[{id:22},{id:21}]},{id:4,status:"no-show"}]);
  assert.equal(base.appointments[0].exercises.length,1);
});
test("Tehran civil midnight, Nowruz and month end are independent of device zone",()=>{
  for(const [instant,expected] of [["2025-03-20T20:29:59.999Z","2025-03-20T23:59:59.999Z"],
    ["2025-03-20T20:30:00Z","2025-03-21T00:00:00Z"],["2026-01-31T20:30:00Z","2026-02-01T00:00:00Z"]]){
    assert.equal(clinicWallTime(new Date(instant)),Date.parse(expected));
  }
  const stamp=syncServerTime("2030-04-01T00:00:00Z");
  assert.ok(Math.abs(+serverInstant()-stamp)<1000);
});
