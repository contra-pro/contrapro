// Native resource staging extension. Prior pinned hosts remain byte-for-byte intact.
import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';import {resolve} from 'node:path';
export const predecessor='bf91060fe8d3a271c97c7eff1a7e220d907f78b313b651ca6708fb9f3994d4b2';
export function deriveOffice(source){
 assert.equal(createHash('sha256').update(source).digest('hex'),predecessor);
 const marker=' static void ConvertDocument(string input,string profileFile,string expected){';assert.equal(source.split(marker).length,2);
 const added=` static void PrepareOffice(string root,string fontFile,string licenseFile){
  stage="office-resource-staging";root=Path.GetFullPath(root).TrimEnd('\\\\');NoLinks(root);
  string soffice=Path.Combine(root,"program","soffice.com");ReadBounded(soffice,32*1024*1024);
  string version=FileVersionInfo.GetVersionInfo(soffice).ProductVersion;Require(!String.IsNullOrWhiteSpace(version));
  byte[] font=ReadBounded(fontFile,10*1024*1024),license=ReadBounded(licenseFile,65536);
  Require(Hash(font)=="63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e");
  Require(Hash(license)=="07fc70bfeb985cc1a87a8587d0a0c80bab11c86c9dc3fd95b6f0cb332f983e96");
  var files=new List<string>();long total=font.Length+license.Length;var clock=Stopwatch.StartNew();
  foreach(string file in Files(root)){Require(files.Count<20000&&clock.ElapsedMilliseconds<120000);byte[] b=ReadBounded(file,256*1024*1024);total+=b.Length;Require(total<=2L*1024*1024*1024);files.Add(file);}
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);ResourceGate(parent,total+WriteLimit);
  string caseRoot=MakeCase(),staged=Path.Combine(caseRoot,"office-runtime");PrivateDirectory(staged);
  foreach(string file in files){Require(clock.ElapsedMilliseconds<120000);string rel=file.Substring(root.Length+1);string destination=Path.Combine(staged,rel);Directory.CreateDirectory(Path.GetDirectoryName(destination));byte[] b=ReadBounded(file,256*1024*1024);WriteNew(destination,b);Require(Hash(ReadBounded(destination,256*1024*1024))==Hash(b));}
  string fonts=Path.Combine(staged,"share","fonts","truetype");Directory.CreateDirectory(fonts);
  WriteNew(Path.Combine(fonts,"ContratPro-NotoSansArabic.ttf"),font);WriteNew(Path.Combine(fonts,"ContratPro-NotoSansArabic.OFL.txt"),license);
  var profile=new RuntimeProfile{root=staged,version=version,files=new Dictionary<string,string>()};
  foreach(string file in Files(staged)){Require(profile.files.Count<20000&&clock.ElapsedMilliseconds<120000);profile.files.Add(file.Substring(staged.Length+1).Replace('\\\\','/'),Hash(ReadBounded(file,256*1024*1024)));}
  byte[] json;using(var memory=new MemoryStream()){new DataContractJsonSerializer(typeof(RuntimeProfile),new DataContractJsonSerializerSettings{UseSimpleDictionaryFormat=true}).WriteObject(memory,profile);json=memory.ToArray();}
  Require(json.Length<=4*1024*1024);string path=Path.Combine(caseRoot,"runtime-profile.json");WriteNew(path,json);
  string report="{\\"status\\":\\"PRIVATE_LIBREOFFICE_PROFILE_PREPARED_NOT_QUALIFIED\\",\\"caseDirectory\\":"+CaseJson()+",\\"profileSha256\\":\\""+Hash(json)+"\\",\\"files\\":"+profile.files.Count+"}";
  WriteNew(Path.Combine(caseRoot,"office-preparation.json"),Encoding.UTF8.GetBytes(report));Console.WriteLine(report);
 }
`;
 source=source.replace(marker,added+marker);
 const dispatch='   if(args.Length>=1&&(args[0]=="--probe"||args[0]=="--hang"))return Probe(args);';assert.equal(source.split(dispatch).length,2);
 return source.replace(dispatch,dispatch+'\n   if(args.Length==4&&args[0]=="--prepare-office"){PrepareOffice(args[1],args[2],args[3]);return 0;}');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=deriveOffice(await readFile(new URL('./WindowsDocxHost.Stdin.cs',import.meta.url),'utf8'));
 await writeFile(new URL('./WindowsDocxHost.Office.cs',import.meta.url),out,{flag:'wx'});console.log(JSON.stringify({status:'OFFICE_SOURCE_PREPARED_NOT_EXECUTED',sha256:createHash('sha256').update(out).digest('hex')}));
}
