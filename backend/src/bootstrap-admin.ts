import { bootstrap } from "./services/admin/identity.js";
import { prisma } from "./config/prisma.js";

try {
  const db=new URL(process.env.DATABASE_URL!);
  if(process.argv[2]!==db.host+db.pathname || process.argv[3]!==process.env.NODE_ENV || process.stdin.isTTY)
    throw new Error("Confirm target and pipe protected input");
  let raw="";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin){raw+=chunk;if(raw.length>2048) throw new Error("Invalid input");}
  const staff=process.argv[4]==="--staff";
  if(process.argv[4] && !staff) throw new Error("Invalid mode");
  await bootstrap(JSON.parse(raw.replace(/^\uFEFF/,"")),staff);
  console.info(staff?"Disabled staff account created. Assign a scoped role from Access.":"Initial administrator created. Sign in using both factors.");
} catch {
  console.error("Setup denied. Check target, mode, private input and whether an administrator already exists.");
  process.exitCode=1;
} finally { await prisma.$disconnect(); }
