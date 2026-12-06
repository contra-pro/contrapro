// Preserve the pinned V1. Only the bounded document transport changes, not confinement.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const originalHash='948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174';
export function derive(source){
 assert.equal(createHash('sha256').update(source).digest('hex'),originalHash);
 let result=source;
 const change=(before,after)=>{assert.equal(result.split(before).length,2);result=result.replace(before,after);};
 change(' static void ConvertDocument(string input,string profileFile,string expected){',` static byte[] ReadDocumentStdin(){
  stage="document-stdin";using(var input=Console.OpenStandardInput())using(var output=new MemoryStream()){
   byte[] buffer=new byte[65536];int n;while((n=input.Read(buffer,0,buffer.Length))>0){Require(output.Length+n<=10*1024*1024);output.Write(buffer,0,n);}return output.ToArray();
  }
 }
 static void ConvertDocument(string input,string profileFile,string expected){`);
 change('byte[] document=ReadBounded(input,10*1024*1024);','byte[] document=input==null?ReadDocumentStdin():ReadBounded(input,10*1024*1024);');
 change('||(args.Length==4&&args[0]=="--convert"))','||(args.Length==4&&args[0]=="--convert")||(args.Length==3&&args[0]=="--convert-stdin"))');
 change('if(args[0]=="--qualify")Qualify();else ConvertDocument(args[1],args[2],args[3]);','if(args[0]=="--qualify")Qualify();else if(args[0]=="--convert-stdin")ConvertDocument(null,args[1],args[2]);else ConvertDocument(args[1],args[2],args[3]);');
 return result;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const source=await readFile(new URL('./WindowsDocxHost.cs',import.meta.url),'utf8');
 const result=derive(source);await writeFile(new URL('./WindowsDocxHost.Stdin.cs',import.meta.url),result,{flag:'wx'});
 console.log(JSON.stringify({status:'NATIVE_STDIN_SOURCE_PREPARED_NOT_COMPILED',sha256:createHash('sha256').update(result).digest('hex')}));
}
