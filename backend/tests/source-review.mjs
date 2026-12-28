// Run from backend. Enumerate literal JSX controls and source dependencies without evaluating project code.
import ts from "typescript";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { posix as path } from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../../",import.meta.url)));
const read = file => readFileSync(file,"utf8");
function files(root) {
  return readdirSync(root,{withFileTypes:true}).flatMap(entry=>{
    if (["node_modules","dist","generated",".git","coverage"].includes(entry.name) || entry.name.endsWith(".zip") ||
      (entry.name.startsWith(".env") && entry.name !== ".env.example")) return [];
    const name=path.join(root,entry.name);
    return entry.isDirectory()? files(name):[name];
  });
}
const all=files(".");
const modules=all.filter(f=>/\.(ts|jsx?|mjs|cjs)$/.test(f));
const graph=new Map(), external=new Set(), controls=[], unresolved=[], empty=[], headings=[];
const compact = value => value.replace(/\s+/g," ").replaceAll("|","/").replaceAll("`","'").slice(0,88);
for (const file of modules) {
  const source=read(file);
  if (!source.trim()) empty.push(file);
  const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
  const edges=[];
  function visit(node) {
    const spec=(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))? node.moduleSpecifier:
      ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword?node.arguments[0]:null;
    if(spec&&ts.isStringLiteral(spec)){
      const value=spec.text;
      if(value.startsWith(".")) {
        const rel=path.join(path.dirname(file),value);
        const resolved=[rel,rel+".jsx",rel+".js",rel.replace(/\.js$/,".ts")].find(candidate=>existsSync(candidate));
        if(resolved) edges.push(resolved);
        else if(!/\/(generated|dist)\//.test(rel)) unresolved.push([file,value]);
      } else if(!value.startsWith("node:")) external.add(value.split("/")[0]);
    }
    if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)) {
      const tag=node.tagName.getText(tree);
      const attrs=Object.fromEntries(node.attributes.properties.filter(ts.isJsxAttribute).map(a=>[a.name.getText(tree),a.initializer?.getText(tree)||"true"]));
      const role=attrs.role?.replaceAll('"',"");
      if(["button","a","input","form","textarea","select","audio","Link","Route","DialogOverlay","DatePicker"].includes(tag) || ["dialog","button","slider"].includes(role)||attrs.onClick) {
        const line=tree.getLineAndCharacterOfPosition(node.getStart()).line+1;
        const caption=attrs["aria-label"]||attrs.title||attrs.name||attrs.id||attrs.path||attrs.label||
          node.parent.children?.filter(ts.isJsxText).map(n=>n.text.trim()).filter(Boolean).join(" ")||attrs.className||tag;
        const action=attrs.onClick||attrs.onChange||attrs.onSubmit||attrs.onClose||attrs.to||attrs.href||attrs.element||attrs.src||
          (tag==="button"&&(attrs.type==='"submit"'||(!attrs.type&&ts.findAncestor(node,n=>ts.isJsxElement(n)&&n.openingElement.tagName.getText(tree)==="form")))?"form submit":attrs.disabled?"disabled":attrs.readOnly?"read only":"container / native / delegated");
        controls.push([file.replace("frontend/src/","")+":"+line, role||tag,compact(caption),compact(action),attrs.disabled==="true"?"disabled":attrs.disabled?"conditional":attrs.readOnly?"read only":"—"]);
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(tree);
  graph.set(file,edges);
  if(source.split("\n").length>500) headings.push(file+" "+source.split("\n").length);
}
const cycles=[],finished=new Set();
function traverse(file,stack=[]) {
  if(stack.includes(file)){cycles.push([...stack.slice(stack.indexOf(file)),file]);return;}
  if(finished.has(file))return;
  finished.add(file);
  for(const child of graph.get(file)||[]) traverse(child,[...stack,file]);
}
for(const key of graph.keys()) traverse(key);
const sourceFiles=all.filter(file=>/\.(css|sql|md|prisma|html|json|toml|example|ts|jsx?|mjs|cjs)$/.test(file));
const bytes=sourceFiles.reduce((sum,file)=>sum+statSync(file).size,0);
console.error(JSON.stringify({files:all.length,sourceFiles:sourceFiles.length,bytes,modules:modules.length,controls:controls.length,cycles,unresolved,empty,large:headings,external:[...external]},null,2));
if(process.argv.includes("--matrix")){
  console.log("# UI control inventory\n\nGenerated from JSX by backend/tests/source-review.mjs. See FINAL_PROJECT_AUDIT.md for scope, contracts and executed evidence by feature. Each row represents a source location, including conditional and repeated controls. Event bindings are static evidence only. Table paths are relative to frontend/src.\n\n| Location | Kind | Label or selector | Binding excerpt | Availability |\n|---|---|---|---|---|");
  for(const row of controls) console.log("| "+row.map(v=>"`"+v+"`").join(" | ")+" |");
}
if (cycles.length || unresolved.length) process.exitCode=1;

