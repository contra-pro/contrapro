// Decode concatenated JSON documents; physical newlines are not record boundaries.
// Never repair malformed JSON, alter strings or discard non-whitespace input.
export function jsonDocuments(text,{maxBytes=4194304,maxDocuments=6}={}){
 if(Buffer.byteLength(text,'utf8')>maxBytes)throw Error('JSON byte bound exceeded');
 const rows=[];let start=-1,depth=0,quoted=false,escaped=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(start<0){if(c===' '||c==='\t'||c==='\r'||c==='\n')continue;if(c!=='{')throw Error('Expected JSON object');start=i;depth=1;continue;}
  if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;}
  else if(c==='"')quoted=true;else if(c==='{'||c==='[')depth++;else if(c==='}'||c===']'){depth--;if(depth===0){rows.push(JSON.parse(text.slice(start,i+1)));if(rows.length>maxDocuments)throw Error('JSON document bound exceeded');start=-1;}}
 }
 if(start>=0||quoted||depth)throw Error('Incomplete JSON document');
 if(rows.length!==maxDocuments)throw Error('Incomplete JSON document sequence');return rows;
}
