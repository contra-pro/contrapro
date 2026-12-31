// Only public section names belong in the fragment. Never copy signing material.
const tabs = ["resume","actions","finance","documents","amendments","sheets"];
export function detailTab(hash:string) {
  if(hash==="#review") return "actions";
  const key=hash.slice(1);
  return hash.startsWith("#")&&tabs.includes(key)?key:"resume";
}
export function rememberDetailTab(key:string) {
  if(!tabs.includes(key))return;
  const hash=key==="resume"?"":"#"+key;
  if(window.location.hash===hash)return;
  const {pathname,search}=window.location;
  window.history.replaceState(window.history.state,"",pathname+search+hash);
}
