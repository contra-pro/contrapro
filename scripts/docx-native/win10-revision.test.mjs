// Source-preservation and security-contract review only. Never compiles or executes C#.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=name=>readFile(new URL(name,import.meta.url),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
const old=await read('WindowsDocxHost.Office.cs');
const next=await read('WindowsDocxHost.Win10.cs');
function section(source,start,end){const i=source.indexOf(start),j=source.indexOf(end,i+start.length);assert.ok(i>=0&&j>i);return source.slice(i,j);}

test('new candidate preserves every previous source and the actual compiled checkpoint',async()=>{
 assert.equal(hash(old),'436df8622770d9cd21a184a0a9a69c5f416ae466695045fce768f1dc682b790c');
 assert.equal(hash(await read('WindowsDocxHost.Stdin.cs')),'bf91060fe8d3a271c97c7eff1a7e220d907f78b313b651ca6708fb9f3994d4b2');
 assert.equal(hash(await read('WindowsDocxHost.cs')),'948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174');
 const bytes=await readFile(new URL('../../.verification/docx-native-office-436df862/WindowsDocxHost.exe',import.meta.url));
 assert.equal(hash(bytes),'eb8f3ac73d91e77a5b148959d14b129afad26b3fdb4b42e3efa19c5bc12cb109');
 assert.ok(next.includes('PREPARED, NOT BUILT OR QUALIFIED'));
});

test('replacement LPAC contract is mandatory before resume, not acceptance of query87',()=>{
 const verify=section(next,' static void VerifyToken(',' static string MakeCase(');
 assert.ok(!next.includes('TokenNumber(token,46)'));
 for(const guard of ['TokenNumber(token,29)==1','Marshal.ReadInt32(caps)==0','TokenSid(token,31).Equals(expectedSid)','TokenSid(token,25).Value=="S-1-16-4096"',
  'user==WindowsIdentity.GetCurrent().User.Value','Require(TokenReadAllowed(token,user,expectedSid.Value)',
  'Require(!TokenReadAllowed(token,user,null)','Require(!TokenReadAllowed(token,user,"S-1-15-2-1")'])assert.ok(verify.includes(guard),guard);
 const run=section(next,' static RunResult Run(',' static bool DeniedRead(');
 assert.ok(run.indexOf('VerifyToken(process.process,')<run.indexOf('ResumeThread(process.thread)'));
 assert.ok(run.indexOf('new IntPtr(0x2000f)')<run.indexOf('Win(CreateProcess('));
 assert.ok(run.includes('CreateAppContainerProfile(profileName,profileName,"Disposable ContratPro document job",IntPtr.Zero,0,out sid)'));
 assert.ok(next.includes('DuplicateTokenEx(token,8,IntPtr.Zero,2,2,out duplicate)'));
 assert.ok(!next.includes('ImpersonateLoggedOnUser')&&!next.includes('SetThreadToken'));
});

test('ordinary AppContainer negative control is stopped before document work; API errors remain failures',()=>{
 const qualify=section(next,' static void Qualify(',' static IEnumerable<string> Files(');
 assert.ok(qualify.includes('"--hang",normal,1000,false)'));
 assert.ok(qualify.includes('ordinaryRejected=e.Message=="DOCX_LPAC_AAP_NOT_EXCLUDED"'));
 assert.ok(qualify.includes('DOCX_ORDINARY_APPCONTAINER_NEGATIVE_CONTROL_FAILED'));
 assert.ok(qualify.includes('DOCX_NEGATIVE_CONTROL_SHUTDOWN_UNCONFIRMED'));
 const convert=section(next,' static void ConvertDocument(',' public static int Main(');
 assert.ok(convert.includes('Run(exe,arguments,workspace,30000)'));
 assert.ok(!convert.includes('30000,false'));
});

test('streaming asset preparation retains verification and publishes the manifest last',()=>{
 const copy=section(next,' static string CopyAsset(',' static void AssetProgress(');
 for(const guard of ['FileMode.CreateNew','FileShare.None','OpenAsset(source)','new byte[65536]',
  'AssetDeadline(clock,budget)','DOCX_ASSET_SOURCE_HASH_MISMATCH','AssetHash(destination,clock,budget)==copied'])assert.ok(copy.includes(guard),guard);
 const prep=section(next,' static void PrepareOffice(',' static void ConvertDocument(');
 assert.ok(!prep.includes('byte[] b=ReadBounded(file,256*1024*1024)'));
 assert.ok(!prep.includes('foreach(string file in Files(staged))'));
 assert.ok(prep.indexOf('CopyAsset(file,destination,')<prep.indexOf('WriteNew(Path.Combine(caseRoot,"runtime-profile.json")'));
 for(const phase of ['office-inventory','office-private-staging','office-font-staging','office-profile-publication'])assert.ok(prep.includes(`stage="${phase}"`));
 assert.equal(section(next,' static void WriteNew(',' static void PrivateDirectory('),section(old,' static void WriteNew(',' static void PrivateDirectory('));
});

test('resource and converter security limits remain finite; assets have a separate budget',()=>{
 assert.ok(next.includes('AssetPreparationBudget=600000, ConversionStagingBudget=75000'));
 for(const guard of ['MemoryLimit=512L*1024*1024','WriteLimit=128L*1024*1024','timeout<=30000','limits.basic.active=64',
  's.availablePhysical>=2UL*1024*1024*1024','disk>=10L*1024*1024*1024+extra','total<=2L*1024*1024*1024','profile.files.Count<=20000',
  'output.Length+n<=10*1024*1024','DOCX_OWNED_PROCESS_SHUTDOWN_UNCONFIRMED'])assert.ok(next.includes(guard),guard);
 const open=section(next,' static FileStream OpenAsset(',' static string AssetHash(');
 assert.ok(open.includes('NoLinks(path)')&&open.includes('info.links==1')&&open.includes('FileAttributes.ReparsePoint'));
});

test('probe network tests accept only access-denied and include IPv6 and controlled LAN/external canaries',()=>{
 assert.equal(section(next,' static bool DeniedConnect(',' static int Probe('),section(old,' static bool DeniedConnect(',' static int Probe('));
 const probe=section(next,' static int Probe(',' static void Qualify(');
 for(const target of ['IPAddress.Loopback','IPAddress.IPv6Loopback','192.0.2.1','2001:db8::1','10.255.255.254'])assert.ok(probe.includes(target));
 assert.ok(probe.includes('aapDenied')&&probe.includes('DOCX_BOUNDARY_PROBE_FAILED'));
 assert.ok(!next.includes('SYNTHETIC_NATIVE_ACCEPTANCE_PASSED')&&!next.includes('NATIVE_DOCX_ACCEPTED'));
});

test('native fixture retains real failures and does not accept unavailable network APIs as isolation',async()=>{
 const probe=await read('BoundaryProbe.Win10.c');
 assert.equal(hash(probe),'58defad20ab26f13df1933f740235aac95db7e52a787691ca7fd05d3ee7d21fe');
 assert.ok(probe.includes('return !sent && error == ERROR_ACCESS_DENIED;'));
 assert.ok(probe.includes('network-observation.json')&&probe.includes('requests_sent'));
 assert.ok(probe.includes('if (!(files && immutable && ipv4 && ipv6 && external4 && external6 && lan)) return 28;'));
 assert.ok(probe.includes('CreateFileW(path, GENERIC_WRITE, 0, NULL, CREATE_NEW'));
 assert.ok(probe.includes('IsProcessInJob(child.hProcess, NULL, &in_job)'));
 assert.ok(!probe.includes('registryRead')&&!probe.includes('internetClient'));
 assert.ok(probe.includes('NetworkIsolationDiagnoseConnectFailureAndGetInfo'));
 assert.ok(probe.includes('network-policy.json'));
 const diagnosis=section(probe,'static BOOL record_network_policy(void)','static BOOL denied_http');
 assert.ok(!diagnosis.includes('probe-passed.json'));
 for(const pin of ['95359e4012cf','bdf58c98252c','3d87e5b7d1c3','182fbffbf5e4']){
  assert.ok(hash(await read(`BoundaryProbe.Win10.${pin}.c`)).startsWith(pin));
 }
});

test('asset-only checkpoint neither executes documents nor manufactures security or admission evidence',async()=>{
 const operator=await read('operator.ps1');
 const branch=section(operator," }elseif($Action -eq 'RevisionAssets'){"," }elseif($Action -in @('Revision','RevisionResume')){");
 assert.ok(branch.includes('Get-RevisionCheckpoint'));
 assert.ok(branch.includes("'revision-assets-consumed.json'"));
 assert.ok(branch.includes("$result['nativeAccepted']=$false")&&branch.includes("$result['documentsExecuted']=$false"));
 for(const call of ['Invoke-CompileHost','Invoke-HostSelfTest','Invoke-HostProbes','Invoke-OfficeQualification','Invoke-PdfAdmission'])assert.ok(!branch.includes(call));
 const resume=section(operator,' }elseif($Action -in @(\'Revision\',\'RevisionResume\')){'," }elseif($Action -eq 'InstallOffice'){");
 assert.ok(resume.indexOf('$probes=Invoke-HostProbes')<resume.indexOf('$result=Invoke-OfficeQualification'));
 assert.ok(resume.includes('Get-RevisionContinuationMarker')&&resume.includes('$probeSourceSha256'));
 assert.ok(resume.includes("if($Action -eq 'RevisionResume'){$compiled=Get-RevisionCheckpoint}"));
});

test('staging candidate retains source and destination hashes, pinned directories, and the exact execution boundary',async()=>{
 const staged=await read('WindowsDocxHost.Win10.Staging.cs');
 assert.equal(hash(next),'4e094d62dcec6be98f64fe43590baf97cacc4701a81624e25fc2043fa706d457');
 assert.equal(section(staged,' static RunResult Run(',' static bool DeniedRead('),section(next,' static RunResult Run(',' static bool DeniedRead('));
 assert.equal(section(staged,' static void Qualify(',' static IEnumerable<string> Files('),section(next,' static void Qualify(',' static IEnumerable<string> Files('));
 assert.ok(staged.includes('0x02200000')&&staged.includes('0x00200000')&&staged.includes('info.links == 1'));
 assert.ok(staged.includes('StreamAsset(input,output,buffer,clock) == expected'));
 assert.ok(staged.includes('StreamAsset(verify,null,buffer,clock) == expected'));
 assert.ok(staged.includes('ConversionStagingBudget=75000')&&staged.includes('staging.json'));
 const operator=await read('operator.ps1');
 const diagnostic=section(operator," if($Action -in @('RevisionMeasure','RevisionStaging')){\n  # Trusted synthetic"," }elseif($Action -eq 'RevisionAssets'){");
 assert.ok(diagnostic.includes('Invoke-BoundFixtureConversions')&&diagnostic.includes('nativeAccepted=$false'));
 assert.ok(!diagnostic.includes('Invoke-PdfAdmission')&&!diagnostic.includes('review-reference.json'));
});

test('direct engine diagnostic preserves the isolation boundary and only runs the manifest-bound engine',async()=>{
 const staged=await read('WindowsDocxHost.Win10.Staging.cs');
 const engine=await read('WindowsDocxHost.Win10.Engine.cs');
 assert.equal(hash(staged),'0b59f1ace9e6ca43f647507b3b04ba6d6a8837c4fd830ef489f2acd0cac7eb03');
 const launch=source=>section(source,' static RunResult Run(',' static bool DeniedRead(');
 const prior=launch(staged).replace('Path.Combine(windows,"System32")+";"+Path.GetDirectoryName(executable)','Path.GetDirectoryName(executable)+";"+Path.Combine(windows,"System32")');
 assert.equal(launch(engine),prior);
 assert.ok(engine.includes('profile.files.ContainsKey(engineRelative)'));
 assert.ok(engine.includes('Path.Combine(runtime,"program","soffice.bin")'));
 assert.ok(engine.includes('Run(exe,arguments,workspace,30000)'));
 assert.ok(!engine.includes('NATIVE_DOCX_ACCEPTED'));
});
