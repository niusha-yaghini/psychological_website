// Operator-only rotation for the Windows training account. No HTTP reset route.
import { randomUUID } from "node:crypto";
import { prisma } from "./dist/config/prisma.js";
import { localFixedOtp, localTrainingEnvironment } from "./dist/config/runtime.js";
import { hashAdminPassword, matches, record } from "./dist/services/admin/identity.js";

try {
  const mode = process.argv[2];
  if (!localTrainingEnvironment(process.env) || process.stdin.isTTY ||
      !["temporary", "restore"].includes(mode)) throw new Error();
  const temporary = localFixedOtp(process.env);
  if (mode === "temporary" && !temporary) throw new Error();

  let original = "";
  for await (const chunk of process.stdin) {
    original += chunk;
    if (original.length > 128) throw new Error();
  }
  original = original.trim();
  if (!/^[A-Za-z0-9+/]{32}$/.test(original)) throw new Error();
  const restoring = mode === "restore";
  const changed = await prisma.$transaction(async tx => {
    const marker = await tx.seedRecord.findUnique({where:{sourceKey:"local-clinic:v1"}});
    if (marker?.model !== "LocalClinic") throw new Error();
    const admin = await tx.user.findFirst({
      where:{phone:"9003300001",role:"ADMIN",isActive:true,isVerified:true,demoIdentity:null,
        adminCredential:{production:false}},
      select:{id:true,adminCredential:{select:{passwordHash:true}}},
    });
    if (!admin?.adminCredential) throw new Error();
    const {passwordHash} = admin.adminCredential;
    const next = restoring ? original : temporary;
    if (await matches(next, passwordHash)) return false;
    if (!await matches(restoring ? "123456" : original, passwordHash)) throw new Error();
    const result = await tx.adminCredential.updateMany({
      where:{userId:admin.id,production:false,passwordHash},
      data:{passwordHash:await hashAdminPassword(next)},
    });
    if (result.count !== 1) throw new Error();
    await tx.authSession.deleteMany({where:{userId:admin.id,issuedRole:"ADMIN"}});
    await record(tx,{adminId:admin.id,requestId:randomUUID()},
      restoring ? "LOCAL_PASSWORD_RESTORED" : "LOCAL_PASSWORD_TEMPORARY","admin",admin.id,"OPERATOR");
    return true;
  });
  console.info(changed ? "Training admin password updated." : "Training admin password already set.");
} catch {
  console.error("Check the local training environment, operator key and credential. No changes applied.");
  process.exitCode = 1;
} finally { await prisma.$disconnect(); }
