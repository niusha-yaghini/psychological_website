import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import sharp from "sharp";
import { Failure } from "../middleware/errors.js";

export const evidenceEnabled=()=>/^[a-f0-9]{64}$/i.test(process.env.EVIDENCE_KEY??"");
function key(){
  if(!evidenceEnabled()) throw new Failure(503,"DOCUMENTS_DISABLED","امکان دریافت مدرک فعال نیست.");
  return Buffer.from(process.env.EVIDENCE_KEY!,"hex");
}
// One requested scan only. Discard filenames, EXIF and the original bytes.
export async function sealEvidence(doctorId:number,encoded:string){
  const secret=key();
  const bytes=Buffer.from(encoded,"base64");
  const invalid=new Failure(400,"DOCUMENT","تصویر مدرک باید JPEG یا PNG معتبر و حداکثر دو مگابایت باشد.");
  if(!bytes.length || bytes.length>2*1024*1024 || bytes.toString("base64")!==encoded ||
    !(bytes.subarray(0,3).equals(Buffer.from([255,216,255])) || bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))) throw invalid;
  const image=await sharp(bytes,{limitInputPixels:16000000,failOn:"warning"}).rotate()
    .resize({width:2000,height:2000,fit:"inside",withoutEnlargement:true}).jpeg({quality:88}).toBuffer().catch(()=>{throw invalid;});
  const nonce=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",secret,nonce);
  cipher.setAAD(Buffer.from(String(doctorId)));
  const body=Buffer.concat([cipher.update(image),cipher.final()]);
  return new Uint8Array(Buffer.concat([nonce,cipher.getAuthTag(),body]));
}
export function openEvidence(doctorId:number,data:Uint8Array){
  const cipher=createDecipheriv("aes-256-gcm",key(),data.slice(0,12));
  cipher.setAAD(Buffer.from(String(doctorId)));
  cipher.setAuthTag(data.slice(12,28));
  return Buffer.concat([cipher.update(data.slice(28)),cipher.final()]).toString("base64");
}
