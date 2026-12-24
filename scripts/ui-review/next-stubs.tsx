import type { AnchorHTMLAttributes,ImgHTMLAttributes } from "react";
export default function Link({href,prefetch:_,...props}:AnchorHTMLAttributes<HTMLAnchorElement>&{prefetch?:boolean}){return <a {...props} href={href}/>;}
export function Image({src,alt,width,height,className}:ImgHTMLAttributes<HTMLImageElement>){return <img src={src} alt={alt} width={width} height={height} className={className}/>;}
function localPath(path:string){
 return document.body.classList.contains("srs-ui")&&/^\/(ar|fr)\/app(?:\/[^?#]*)?$/.test(path)?path+"?ui=4":path;
}
export const useRouter=()=>({push:(path:string)=>location.assign(localPath(path)),replace:(path:string)=>location.replace(localPath(path)),refresh:()=>location.reload()});
export const notFound=()=>{throw Error("Fixture route unavailable");};
