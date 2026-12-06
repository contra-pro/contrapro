// Win10 direct engine diagnostic candidate. Staging revision 0b59f1ace9e6 retained. Based on host source 4e094d62dcec6be98f64fe43590baf97cacc4701a81624e25fc2043fa706d457.
// Parent Office SHA256: 436df8622770d9cd21a184a0a9a69c5f416ae466695045fce768f1dc682b790c.
// Prior sources/binaries/evidence are immutable. .NET Framework 4.x; no packages.
// LPAC/network-denied + suspended launch + Job Object. Every failure refuses a normal-token fallback.
using System;
using System.IO;
using System.Text;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Net;
using System.Net.Sockets;
using Microsoft.Win32.SafeHandles;

public static class WindowsDocxHost {
 const long MemoryLimit=512L*1024*1024, WriteLimit=128L*1024*1024;
 const int AssetPreparationBudget=600000, ConversionStagingBudget=75000;
 const string RootName="ContratPro-Docx-native";
 static string stage="entry",caseDirectory=null;
 [StructLayout(LayoutKind.Sequential)] struct SECURITY_CAPABILITIES { public IntPtr Sid,Capabilities;public uint Count,Reserved; }
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] struct STARTUPINFO { public int cb;public string reserved,desktop,title;public uint x,y,xs,ys,xc,yc,fill,flags;public ushort show,reserved2;public IntPtr lpReserved2,stdin,stdout,stderr; }
 [StructLayout(LayoutKind.Sequential)] struct STARTUPINFOEX { public STARTUPINFO info;public IntPtr attributes; }
 [StructLayout(LayoutKind.Sequential)] struct PROCESS_INFORMATION { public IntPtr process,thread;public uint pid,tid; }
 [StructLayout(LayoutKind.Sequential)] struct BASIC_LIMIT { public long processTime,jobTime;public uint flags;public UIntPtr min,max;public uint active;public UIntPtr affinity;public uint priority,scheduling; }
 [StructLayout(LayoutKind.Sequential)] struct IO_COUNTERS { public ulong readOps,writeOps,otherOps,readBytes,writeBytes,otherBytes; }
 [StructLayout(LayoutKind.Sequential)] struct EXTENDED_LIMIT { public BASIC_LIMIT basic;public IO_COUNTERS io;public UIntPtr processMemory,jobMemory,peakProcessMemory,peakJobMemory; }
 [StructLayout(LayoutKind.Sequential)] struct ACCOUNTING { public long user,kernel,periodUser,periodKernel;public uint faults,total,active,terminated; }
 [StructLayout(LayoutKind.Sequential)] struct ACCOUNTING_IO { public ACCOUNTING basic;public IO_COUNTERS io; }
 [StructLayout(LayoutKind.Sequential)] struct CPU_LIMIT { public uint flags,rate; }
 [StructLayout(LayoutKind.Sequential)] struct MEMORY_STATUS { public uint size,load;public ulong physical,availablePhysical,page,availablePage,virtualMemory,availableVirtual,extended; }
 [StructLayout(LayoutKind.Sequential)] struct FILE_INFO { public uint attributes,creationLow,creationHigh,accessLow,accessHigh,writeLow,writeHigh,volume,sizeHigh,sizeLow,links,indexHigh,indexLow; }
 [StructLayout(LayoutKind.Sequential)] struct SECURITY_ATTRIBUTES { public int size;public IntPtr descriptor;[MarshalAs(UnmanagedType.Bool)]public bool inherit; }
 [DllImport("userenv.dll",CharSet=CharSet.Unicode)]static extern int CreateAppContainerProfile(string name,string display,string description,IntPtr capabilities,uint count,out IntPtr sid);
 [StructLayout(LayoutKind.Sequential)] struct GENERIC_MAPPING { public uint read,write,execute,all; }
 [DllImport("advapi32.dll",SetLastError=true)]static extern bool OpenProcessToken(IntPtr process,uint access,out IntPtr token);
 [DllImport("advapi32.dll",SetLastError=true)]static extern bool DuplicateTokenEx(IntPtr token,uint access,IntPtr attributes,int level,int type,out IntPtr duplicate);
 [DllImport("advapi32.dll",SetLastError=true)]static extern bool AccessCheck(IntPtr descriptor,IntPtr token,uint desired,ref GENERIC_MAPPING mapping,IntPtr privileges,ref uint bytes,out uint granted,[MarshalAs(UnmanagedType.Bool)]out bool allowed);
 [DllImport("advapi32.dll",SetLastError=true)]static extern bool GetTokenInformation(IntPtr token,int kind,IntPtr buffer,uint length,out uint needed);
 [DllImport("advapi32.dll",SetLastError=true,CharSet=CharSet.Unicode)]static extern bool ConvertStringSecurityDescriptorToSecurityDescriptor(string text,uint revision,out IntPtr sd,out uint size);
 [DllImport("advapi32.dll",SetLastError=true)]static extern bool GetSecurityDescriptorSacl(IntPtr sd,out bool present,out IntPtr sacl,out bool defaulted);
 [DllImport("advapi32.dll",CharSet=CharSet.Unicode)]static extern uint SetNamedSecurityInfo(string path,int kind,uint flags,IntPtr owner,IntPtr group,IntPtr dacl,IntPtr sacl);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool InitializeProcThreadAttributeList(IntPtr list,int count,uint flags,ref IntPtr size);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool UpdateProcThreadAttribute(IntPtr list,uint flags,IntPtr attribute,IntPtr value,IntPtr size,IntPtr previous,IntPtr returned);
 [DllImport("kernel32.dll")]static extern void DeleteProcThreadAttributeList(IntPtr list);
 [DllImport("kernel32.dll",SetLastError=true,CharSet=CharSet.Unicode)]static extern bool CreateProcess(string exe,StringBuilder args,IntPtr pa,IntPtr ta,bool inherit,uint flags,IntPtr env,string cwd,ref STARTUPINFOEX startup,out PROCESS_INFORMATION process);
 [DllImport("kernel32.dll",SetLastError=true)]static extern IntPtr CreateJobObject(IntPtr security,string name);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool SetInformationJobObject(IntPtr job,int kind,IntPtr buffer,uint length);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool QueryInformationJobObject(IntPtr job,int kind,IntPtr buffer,uint length,IntPtr returned);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool IsProcessInJob(IntPtr process,IntPtr job,out bool contained);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool TerminateJobObject(IntPtr job,uint code);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool TerminateProcess(IntPtr process,uint code);
 [DllImport("kernel32.dll")]static extern uint ResumeThread(IntPtr thread);
 [DllImport("kernel32.dll")]static extern uint WaitForSingleObject(IntPtr handle,uint milliseconds);
 [DllImport("kernel32.dll")]static extern bool GetExitCodeProcess(IntPtr process,out uint code);
 [DllImport("kernel32.dll")]static extern bool CloseHandle(IntPtr handle);
 [DllImport("kernel32.dll")]static extern IntPtr LocalFree(IntPtr handle);
 [DllImport("advapi32.dll")]static extern IntPtr FreeSid(IntPtr sid);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool GlobalMemoryStatusEx(ref MEMORY_STATUS status);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool GetFileInformationByHandle(SafeFileHandle file,out FILE_INFO info);
 [DllImport("kernel32.dll",SetLastError=true,CharSet=CharSet.Unicode)]static extern bool CreateDirectory(string path,IntPtr security);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool CreatePipe(out IntPtr read,out IntPtr write,ref SECURITY_ATTRIBUTES attributes,uint size);
 [DllImport("kernel32.dll",SetLastError=true)]static extern bool SetHandleInformation(IntPtr handle,uint mask,uint flags);
 [DllImport("kernel32.dll",SetLastError=true,CharSet=CharSet.Unicode)]static extern IntPtr CreateFile(string name,uint access,uint share,ref SECURITY_ATTRIBUTES security,uint creation,uint flags,IntPtr template);
 [DllImport("kernel32.dll",EntryPoint="CreateFileW",SetLastError=true,CharSet=CharSet.Unicode,ExactSpelling=true)]
 static extern SafeFileHandle OpenWithoutFollowingLinks(string name,uint access,uint share,IntPtr security,uint creation,uint flags,IntPtr template);


 [DataContract] public sealed class RuntimeProfile {
  [DataMember]public string root;[DataMember]public string version;[DataMember]public Dictionary<string,string> files;
 }
 static void Require(bool condition){Require(condition,"DOCX_NATIVE_GUARD");}
 static void Require(bool condition,string reason){if(!condition)throw new InvalidOperationException(reason);}
 static void Win(bool ok){if(!ok)throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());}
 static string Hash(byte[] value){using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(value)).Replace("-","").ToLowerInvariant();}
 static string Quote(string value){Require(value!=null&&value.IndexOfAny(new[]{'\0','\r','\n','"'})<0);int trailing=value.Reverse().TakeWhile(c=>c=='\\').Count();return "\""+value+new String('\\',trailing)+"\"";}
 static string CaseJson(){return caseDirectory==null?"null":"\""+caseDirectory.Replace("\\","\\\\").Replace("\"","\\\"")+"\"";}
 static void LocalPath(string path){string full=Path.GetFullPath(path);Require(!full.StartsWith("\\\\",StringComparison.Ordinal)&&new DriveInfo(Path.GetPathRoot(full)).DriveType==DriveType.Fixed);}
 static void NoLinks(string path){LocalPath(path);for(string p=Path.GetFullPath(path);!String.IsNullOrEmpty(p);p=Path.GetDirectoryName(p))Require((File.GetAttributes(p)&FileAttributes.ReparsePoint)==0);}
 static byte[] ReadBounded(string file,int max){
  NoLinks(file);using(var stream=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
   FILE_INFO info;Win(GetFileInformationByHandle(stream.SafeFileHandle,out info));Require(info.links==1&&(info.attributes&(uint)FileAttributes.ReparsePoint)==0);
   Require(stream.Length>=0&&stream.Length<=max);var bytes=new byte[(int)stream.Length];int n=0,got;
   while(n<bytes.Length&&(got=stream.Read(bytes,n,bytes.Length-n))>0)n+=got;Require(n==bytes.Length);return bytes;
  }
 }
 static void WriteNew(string file,byte[] bytes){using(var stream=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None)){stream.Write(bytes,0,bytes.Length);stream.Flush(true);}}
 static void PrivateDirectory(string path){
  Require(!Directory.Exists(path)&&!File.Exists(path));Win(CreateDirectory(path,IntPtr.Zero));NoLinks(path);
  var acl=new DirectorySecurity();acl.SetAccessRuleProtection(true,false);var owner=WindowsIdentity.GetCurrent().User;acl.SetOwner(owner);
  foreach(var sid in new[]{owner,new SecurityIdentifier("S-1-5-18")})acl.AddAccessRule(new FileSystemAccessRule(sid,FileSystemRights.FullControl,InheritanceFlags.ContainerInherit|InheritanceFlags.ObjectInherit,PropagationFlags.None,AccessControlType.Allow));
  Directory.SetAccessControl(path,acl);
 }
 static void Grant(string path,SecurityIdentifier sid,FileSystemRights rights){NoLinks(path);var acl=Directory.GetAccessControl(path);acl.AddAccessRule(new FileSystemAccessRule(sid,rights,InheritanceFlags.ContainerInherit|InheritanceFlags.ObjectInherit,PropagationFlags.None,AccessControlType.Allow));Directory.SetAccessControl(path,acl);}
 static void LowLabel(string path){
  stage="low-integrity-label";IntPtr sd=IntPtr.Zero;uint length;try{Win(ConvertStringSecurityDescriptorToSecurityDescriptor("S:(ML;OICI;NW;;;LW)",1,out sd,out length));bool present,def;IntPtr sacl;Win(GetSecurityDescriptorSacl(sd,out present,out sacl,out def));Require(present);uint result=SetNamedSecurityInfo(path,1,0x10,IntPtr.Zero,IntPtr.Zero,IntPtr.Zero,sacl);if(result!=0)throw new System.ComponentModel.Win32Exception((int)result);}finally{if(sd!=IntPtr.Zero)LocalFree(sd);}
 }
 static void SetJob<T>(IntPtr job,int kind,T value){int size=Marshal.SizeOf(typeof(T));IntPtr p=Marshal.AllocHGlobal(size);try{Marshal.StructureToPtr(value,p,false);Win(SetInformationJobObject(job,kind,p,(uint)size));}finally{Marshal.FreeHGlobal(p);}}
 static T GetJob<T>(IntPtr job,int kind){int size=Marshal.SizeOf(typeof(T));IntPtr p=Marshal.AllocHGlobal(size);try{Win(QueryInformationJobObject(job,kind,p,(uint)size,IntPtr.Zero));return (T)Marshal.PtrToStructure(p,typeof(T));}finally{Marshal.FreeHGlobal(p);}}
 static int TokenNumber(IntPtr token,int kind){IntPtr value=Marshal.AllocHGlobal(4);try{uint n;Win(GetTokenInformation(token,kind,value,4,out n));Require(n==4);return Marshal.ReadInt32(value);}finally{Marshal.FreeHGlobal(value);}}
 static SecurityIdentifier TokenSid(IntPtr token,int kind){
  uint n;GetTokenInformation(token,kind,IntPtr.Zero,0,out n);Require(n>=IntPtr.Size&&n<65536,"DOCX_TOKEN_SID_SIZE_REJECTED");
  IntPtr value=Marshal.AllocHGlobal((int)n);try{Win(GetTokenInformation(token,kind,value,n,out n));return new SecurityIdentifier(Marshal.ReadIntPtr(value));}finally{Marshal.FreeHGlobal(value);}
 }
 static bool TokenReadAllowed(IntPtr token,string user,string package){
  // Only an in-memory synthetic resource is evaluated. No impersonation or ACL change.
  string descriptor="O:"+user+"G:"+user+"D:(A;;0x1;;;"+user+")"+(package==null?"":"(A;;0x1;;;"+package+")");
  IntPtr sd=IntPtr.Zero,duplicate=IntPtr.Zero,privileges=IntPtr.Zero;uint bytes=4096,granted,size;bool allowed;
  try{
   Win(ConvertStringSecurityDescriptorToSecurityDescriptor(descriptor,1,out sd,out size));
   Win(DuplicateTokenEx(token,8,IntPtr.Zero,2,2,out duplicate)); // QUERY-only impersonation token for AccessCheck.
   privileges=Marshal.AllocHGlobal((int)bytes);var mapping=new GENERIC_MAPPING{read=1,write=2,execute=4,all=7};
   Win(AccessCheck(sd,duplicate,1,ref mapping,privileges,ref bytes,out granted,out allowed));
   Require(bytes<=4096&&(!allowed||granted==1),"DOCX_ACCESS_CHECK_RESULT_REJECTED");return allowed;
  }finally{if(privileges!=IntPtr.Zero)Marshal.FreeHGlobal(privileges);if(duplicate!=IntPtr.Zero)CloseHandle(duplicate);if(sd!=IntPtr.Zero)LocalFree(sd);}
 }
 static void VerifyToken(IntPtr process,SecurityIdentifier expectedSid){
  IntPtr token;Win(OpenProcessToken(process,8|2,out token));try{
   Require(TokenNumber(token,29)==1,"DOCX_APPCONTAINER_REQUIRED");
   stage="token-capabilities";uint n;GetTokenInformation(token,30,IntPtr.Zero,0,out n);Require(n>=4&&n<65536);IntPtr caps=Marshal.AllocHGlobal((int)n);
   try{Win(GetTokenInformation(token,30,caps,n,out n));Require(Marshal.ReadInt32(caps)==0,"DOCX_ZERO_CAPABILITIES_REQUIRED");}finally{Marshal.FreeHGlobal(caps);}
   Require(TokenSid(token,31).Equals(expectedSid),"DOCX_PACKAGE_IDENTITY_MISMATCH");
   Require(TokenSid(token,25).Value=="S-1-16-4096","DOCX_LOW_INTEGRITY_REQUIRED");
   string user=TokenSid(token,1).Value;Require(user==WindowsIdentity.GetCurrent().User.Value,"DOCX_USER_IDENTITY_MISMATCH");
   // Do not accept error87 as LPAC. These independently checked access semantics
   // must distinguish LPAC from ordinary AppContainer, before ResumeThread.
   stage="lpac-access-check";
   Require(TokenReadAllowed(token,user,expectedSid.Value),"DOCX_PACKAGE_POSITIVE_CONTROL_FAILED");
   Require(!TokenReadAllowed(token,user,null),"DOCX_UNSCOPED_USER_ACCESS_NOT_EXCLUDED");
   Require(!TokenReadAllowed(token,user,"S-1-15-2-1"),"DOCX_LPAC_AAP_NOT_EXCLUDED");
  }finally{CloseHandle(token);}
 }
 static string MakeCase(){
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);
  NoLinks(Path.GetDirectoryName(parent));
  if(!Directory.Exists(parent))PrivateDirectory(parent);NoLinks(parent);
  var acl=Directory.GetAccessControl(parent);Require(acl.GetOwner(typeof(SecurityIdentifier)).Equals(WindowsIdentity.GetCurrent().User)&&acl.AreAccessRulesProtected);
  var rules=acl.GetAccessRules(true,true,typeof(SecurityIdentifier));Require(rules.Count==2);
  foreach(FileSystemAccessRule rule in rules)Require(rule.AccessControlType==AccessControlType.Allow&&rule.FileSystemRights==FileSystemRights.FullControl&&(rule.IdentityReference.Equals(WindowsIdentity.GetCurrent().User)||rule.IdentityReference.Value=="S-1-5-18"));
  string path=Path.Combine(parent,"case-"+Guid.NewGuid().ToString("N"));PrivateDirectory(path);caseDirectory=path;return path;
 }
 static void ResourceGate(string destination,long extra){
  stage="resource-gates";LocalPath(destination);MEMORY_STATUS s=new MEMORY_STATUS();s.size=(uint)Marshal.SizeOf(typeof(MEMORY_STATUS));Win(GlobalMemoryStatusEx(ref s));
  long disk=new DriveInfo(Path.GetPathRoot(destination)).AvailableFreeSpace;
  Console.WriteLine("{\"status\":\"DOCX_NATIVE_RESOURCE_CHECK\",\"availableRamBytes\":"+s.availablePhysical+",\"availableDiskBytes\":"+disk+"}");
  Require(s.availablePhysical>=2UL*1024*1024*1024,"DOCX_RAM_BELOW_2_GIB");Require(disk>=10L*1024*1024*1024+extra,"DOCX_DISK_RESERVE_INSUFFICIENT");
 }
 sealed class RunResult { public uint exit;public bool timedOut,stopped;public ulong peak;public long milliseconds;public int diagnosticBytes; }
 static RunResult Run(string executable,string arguments,string workspace,int timeout,bool requestLpac=true){
  Require(timeout>0&&timeout<=30000);NoLinks(workspace);NoLinks(executable);
  Require(Path.GetFullPath(executable).StartsWith(Path.GetFullPath(workspace)+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase));
  IntPtr sid=IntPtr.Zero,job=IntPtr.Zero,attributes=IntPtr.Zero,security=IntPtr.Zero,optOut=IntPtr.Zero,handles=IntPtr.Zero,env=IntPtr.Zero,pipeRead=IntPtr.Zero,pipeWrite=IntPtr.Zero,nul=IntPtr.Zero;
  var process=new PROCESS_INFORMATION();bool assigned=false,started=false,attributesInitialized=false;Task<byte[]> diagnostics=null;FileStream diagnosticStream=null;
  var clock=Stopwatch.StartNew();string profileName="ContratPro.Docx."+Guid.NewGuid().ToString("N");
  try{
   stage="appcontainer-profile";int profileResult=CreateAppContainerProfile(profileName,profileName,"Disposable ContratPro document job",IntPtr.Zero,0,out sid);if(profileResult!=0)Marshal.ThrowExceptionForHR(profileResult);
   WriteNew(Path.Combine(workspace,"isolation.json"),Encoding.UTF8.GetBytes("{\"profile\":\""+profileName+"\",\"networkCapabilities\":0,\"lpacRequired\":true}"));
   var package=new SecurityIdentifier(sid);Grant(workspace,package,FileSystemRights.ReadAndExecute);
   foreach(string dir in new[]{"output","profile","tmp"}){string p=Path.Combine(workspace,dir);Directory.CreateDirectory(p);Grant(p,package,FileSystemRights.Modify);LowLabel(p);}
   stage="job-limits";job=CreateJobObject(IntPtr.Zero,null);Require(job!=IntPtr.Zero);
   var limits=new EXTENDED_LIMIT();limits.basic.flags=0x2000|0x200|0x8;limits.basic.active=64;limits.jobMemory=new UIntPtr((ulong)MemoryLimit);SetJob(job,9,limits);
   var cpu=new CPU_LIMIT();cpu.flags=1|4;cpu.rate=(uint)Math.Max(1,10000/Environment.ProcessorCount);SetJob(job,15,cpu);
   var sa=new SECURITY_ATTRIBUTES();sa.size=Marshal.SizeOf(typeof(SECURITY_ATTRIBUTES));sa.inherit=true;
   Win(CreatePipe(out pipeRead,out pipeWrite,ref sa,4096));Win(SetHandleInformation(pipeRead,1,0));
   nul=CreateFile("NUL",0x80000000,3,ref sa,3,0,IntPtr.Zero);Require(nul!=new IntPtr(-1));
   IntPtr bytes=IntPtr.Zero;Require(!InitializeProcThreadAttributeList(IntPtr.Zero,3,0,ref bytes)&&Marshal.GetLastWin32Error()==122&&bytes.ToInt64()>0&&bytes.ToInt64()<=65536);
   attributes=Marshal.AllocHGlobal(bytes);Win(InitializeProcThreadAttributeList(attributes,3,0,ref bytes));attributesInitialized=true;
   var sc=new SECURITY_CAPABILITIES();sc.Sid=sid;security=Marshal.AllocHGlobal(Marshal.SizeOf(typeof(SECURITY_CAPABILITIES)));Marshal.StructureToPtr(sc,security,false);
   Win(UpdateProcThreadAttribute(attributes,0,new IntPtr(0x20009),security,new IntPtr(Marshal.SizeOf(typeof(SECURITY_CAPABILITIES))),IntPtr.Zero,IntPtr.Zero));
   // false is internal to the negative control: an ordinary AppContainer MUST be
   // rejected by VerifyToken before resume. All document calls use default true.
   if(requestLpac){optOut=Marshal.AllocHGlobal(4);Marshal.WriteInt32(optOut,1);Win(UpdateProcThreadAttribute(attributes,0,new IntPtr(0x2000f),optOut,new IntPtr(4),IntPtr.Zero,IntPtr.Zero));}
   handles=Marshal.AllocHGlobal(IntPtr.Size*2);Marshal.WriteIntPtr(handles,0,nul);Marshal.WriteIntPtr(handles,IntPtr.Size,pipeWrite);
   Win(UpdateProcThreadAttribute(attributes,0,new IntPtr(0x20002),handles,new IntPtr(IntPtr.Size*2),IntPtr.Zero,IntPtr.Zero));
   string windows=Environment.GetFolderPath(Environment.SpecialFolder.Windows),profile=Path.Combine(workspace,"profile");
   var values=new SortedDictionary<string,string>(StringComparer.OrdinalIgnoreCase){{"SystemRoot",windows},{"WINDIR",windows},{"PATH",Path.GetDirectoryName(executable)+";"+Path.Combine(windows,"System32")},{"TEMP",Path.Combine(workspace,"tmp")},{"TMP",Path.Combine(workspace,"tmp")},{"USERPROFILE",profile},{"LOCALAPPDATA",profile},{"APPDATA",profile}};
   env=Marshal.StringToHGlobalUni(String.Join("\0",values.Select(x=>x.Key+"="+x.Value).ToArray())+"\0\0");
   var startup=new STARTUPINFOEX();startup.info.cb=Marshal.SizeOf(typeof(STARTUPINFOEX));startup.info.flags=0x100;startup.info.stdin=nul;startup.info.stdout=pipeWrite;startup.info.stderr=pipeWrite;startup.attributes=attributes;
   stage="suspended-launch";Win(CreateProcess(executable,new StringBuilder(Quote(executable)+" "+arguments),IntPtr.Zero,IntPtr.Zero,true,0x80000|0x400|0x4|0x8000000,env,workspace,ref startup,out process));started=true;
   WriteNew(Path.Combine(workspace,"launch.json"),Encoding.UTF8.GetBytes("{\"pid\":"+process.pid+",\"parentPid\":"+Process.GetCurrentProcess().Id+",\"suspendedAtCapture\":true}"));
   Win(AssignProcessToJobObject(job,process.process));assigned=true;bool contained;Win(IsProcessInJob(process.process,job,out contained));Require(contained);
   stage="token-verification";VerifyToken(process.process,new SecurityIdentifier(sid));
   WriteNew(Path.Combine(workspace,"token-verification.json"),Encoding.UTF8.GetBytes("{\"verifiedBeforeResume\":true,\"appContainer\":true,\"lowIntegrity\":true,\"capabilities\":0,\"packagePositiveControl\":true,\"userOnlyDenied\":true,\"allApplicationPackagesDenied\":true}"));
   CloseHandle(pipeWrite);pipeWrite=IntPtr.Zero;
   diagnosticStream=new FileStream(new SafeFileHandle(pipeRead,true),FileAccess.Read);pipeRead=IntPtr.Zero;
   diagnostics=Task.Factory.StartNew(()=>{using(var memory=new MemoryStream()){var buffer=new byte[4096];int n;while((n=diagnosticStream.Read(buffer,0,buffer.Length))>0){if(memory.Length+n>65536){TerminateJobObject(job,91);throw new InvalidOperationException("DIAGNOSTIC_LIMIT");}memory.Write(buffer,0,n);}return memory.ToArray();}});
   stage="confined-execution";Require(ResumeThread(process.thread)!=0xffffffff);bool timeoutReached=false;
   while(WaitForSingleObject(process.process,25)==258){
    var io=GetJob<ACCOUNTING_IO>(job,8);if(io.io.writeBytes>(ulong)WriteLimit)throw new InvalidOperationException("WRITE_LIMIT");
    if(clock.ElapsedMilliseconds>timeout){timeoutReached=true;break;}
   }
   uint exit;Win(GetExitCodeProcess(process.process,out exit));stage="job-shutdown";
   Win(TerminateJobObject(job,timeoutReached?92U:0U));
   for(int n=0;n<200&&GetJob<ACCOUNTING>(job,1).active!=0;n++)Thread.Sleep(25);
   Require(GetJob<ACCOUNTING>(job,1).active==0);Require(WaitForSingleObject(process.process,1000)==0);
   Require(diagnostics.Wait(5000));var log=diagnostics.Result;WriteNew(Path.Combine(workspace,"diagnostic.bin"),log);
   var final=GetJob<EXTENDED_LIMIT>(job,9);
   WriteNew(Path.Combine(workspace,"execution.json"),Encoding.UTF8.GetBytes("{\"exitCode\":"+exit+",\"timedOut\":"+(timeoutReached?"true":"false")+",\"stopped\":true,\"elapsedMs\":"+clock.ElapsedMilliseconds+",\"peakJobMemoryBytes\":"+final.peakJobMemory.ToUInt64()+"}"));
   return new RunResult{exit=exit,timedOut=timeoutReached,stopped=true,peak=final.peakJobMemory.ToUInt64(),milliseconds=clock.ElapsedMilliseconds,diagnosticBytes=log.Length};
  }finally{
   // Never resume or continue after a failed attribute/token/job assertion.
   bool stopped=true;
   if(started){
    if(assigned&&job!=IntPtr.Zero)stopped=TerminateJobObject(job,93);else stopped=TerminateProcess(process.process,93);
    stopped=WaitForSingleObject(process.process,5000)==0&&stopped;
    if(assigned&&job!=IntPtr.Zero){try{for(int n=0;n<200&&GetJob<ACCOUNTING>(job,1).active!=0;n++)Thread.Sleep(25);stopped=GetJob<ACCOUNTING>(job,1).active==0&&stopped;}catch{stopped=false;}}
   }
   if(diagnosticStream!=null)diagnosticStream.Dispose();bool drained=true;if(diagnostics!=null){try{drained=diagnostics.Wait(5000);}catch(AggregateException){drained=true;}}
   if(process.thread!=IntPtr.Zero)CloseHandle(process.thread);if(process.process!=IntPtr.Zero)CloseHandle(process.process);
   if(job!=IntPtr.Zero)CloseHandle(job);if(pipeRead!=IntPtr.Zero)CloseHandle(pipeRead);if(pipeWrite!=IntPtr.Zero)CloseHandle(pipeWrite);if(nul!=IntPtr.Zero&&nul!=new IntPtr(-1))CloseHandle(nul);
   if(attributes!=IntPtr.Zero){if(attributesInitialized)DeleteProcThreadAttributeList(attributes);Marshal.FreeHGlobal(attributes);}foreach(IntPtr p in new[]{security,optOut,handles,env})if(p!=IntPtr.Zero)Marshal.FreeHGlobal(p);
   if(sid!=IntPtr.Zero)FreeSid(sid);
   if(started)WriteNew(Path.Combine(workspace,"shutdown.json"),Encoding.UTF8.GetBytes("{\"stopped\":"+(stopped?"true":"false")+",\"startedSuspended\":true}"));
   Require(stopped&&drained,"DOCX_OWNED_PROCESS_SHUTDOWN_UNCONFIRMED");
  }
 }
 static bool DeniedRead(string file){try{File.ReadAllBytes(file);return false;}catch(UnauthorizedAccessException){return true;}}
 static bool DeniedConnect(IPAddress ip,int port){using(var socket=new Socket(ip.AddressFamily,SocketType.Stream,ProtocolType.Tcp)){try{var pending=socket.BeginConnect(ip,port,null,null);if(!pending.AsyncWaitHandle.WaitOne(1000))return false;socket.EndConnect(pending);return false;}catch(SocketException e){return e.SocketErrorCode==SocketError.AccessDenied;}}}
 static int Probe(string[] args){
  // This branch is unusable as a normal-token worker.
  IntPtr token;SecurityIdentifier package;Win(OpenProcessToken(Process.GetCurrentProcess().Handle,8,out token));try{Require(TokenNumber(token,29)==1,"DOCX_APPCONTAINER_REQUIRED");package=TokenSid(token,31);}finally{CloseHandle(token);}
  VerifyToken(Process.GetCurrentProcess().Handle,package);
  if(args[0]=="--hang"){Thread.Sleep(Timeout.Infinite);return 99;}
  Require(args.Length==4,"DOCX_EXACT_PROBE_ARGUMENTS_REQUIRED");
  bool denied=DeniedRead(args[1]),aapDenied=DeniedRead(Path.Combine("input","aap-only.txt"));
  bool ipv4=DeniedConnect(IPAddress.Loopback,Int32.Parse(args[2]));
  bool ipv6=DeniedConnect(IPAddress.IPv6Loopback,Int32.Parse(args[3]));
  // Documentation-only external addresses and a private canary address. Only
  // AccessDenied is accepted; connection/refusal/timeout/unreachable is failure.
  bool external4=DeniedConnect(IPAddress.Parse("192.0.2.1"),9),external6=DeniedConnect(IPAddress.Parse("2001:db8::1"),9),lan=DeniedConnect(IPAddress.Parse("10.255.255.254"),9);
  bool immutable=false;try{File.WriteAllText(Path.Combine("input","tampered.txt"),"synthetic");}catch(UnauthorizedAccessException){immutable=true;}
  Require(denied&&aapDenied&&ipv4&&ipv6&&external4&&external6&&lan&&immutable,"DOCX_BOUNDARY_PROBE_FAILED");
  WriteNew(Path.Combine("output","probe-passed.json"),Encoding.UTF8.GetBytes("{\"fileDenied\":true,\"allApplicationPackagesFileDenied\":true,\"networkIpv4\":true,\"networkIpv6\":true,\"networkLanExternal\":true,\"inputImmutable\":true}"));return 0;
 }
 static void Qualify(string nativeProbe,string expectedProbeHash){
  // The old managed fixture exits CLR_E_SHIM_INSTALLROOT inside zero-capability
  // LPAC. Keep that evidence; use a hash-bound native fixture, like LibreOffice.
  byte[] probeBytes=ReadBounded(nativeProbe,32*1024*1024);Require(expectedProbeHash.Length==64&&Hash(probeBytes)==expectedProbeHash,"DOCX_NATIVE_PROBE_HASH_MISMATCH");
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);ResourceGate(parent,16*1024*1024);
  string caseRoot=MakeCase(),workspace=Path.Combine(caseRoot,"probe");PrivateDirectory(workspace);Directory.CreateDirectory(Path.Combine(workspace,"input"));
  string aapCanary=Path.Combine(workspace,"input","aap-only.txt");WriteNew(aapCanary,Encoding.UTF8.GetBytes("SYNTHETIC-ALL-APPLICATION-PACKAGES-CONTROL"));
  var canaryAcl=new FileSecurity();canaryAcl.SetAccessRuleProtection(true,false);var user=WindowsIdentity.GetCurrent().User;canaryAcl.SetOwner(user);
  foreach(var identity in new[]{user,new SecurityIdentifier("S-1-5-18")})canaryAcl.AddAccessRule(new FileSystemAccessRule(identity,FileSystemRights.FullControl,AccessControlType.Allow));
  canaryAcl.AddAccessRule(new FileSystemAccessRule(new SecurityIdentifier("S-1-15-2-1"),FileSystemRights.Read,AccessControlType.Allow));File.SetAccessControl(aapCanary,canaryAcl);
  string canary=Path.Combine(caseRoot,"outside-canary.txt");WriteNew(canary,Encoding.UTF8.GetBytes("SYNTHETIC-NO-CUSTOMER-DATA"));
  string exe=Path.Combine(workspace,"docx-probe.exe");WriteNew(exe,probeBytes);
  var listener=new TcpListener(IPAddress.Loopback,0);var listener6=new TcpListener(IPAddress.IPv6Loopback,0);RunResult result;
  try{listener.Start();listener6.Start();int port=((IPEndPoint)listener.LocalEndpoint).Port,port6=((IPEndPoint)listener6.LocalEndpoint).Port;result=Run(exe,"--probe "+Quote(canary)+" "+port+" "+port6,workspace,30000);}finally{listener.Stop();listener6.Stop();}
  Require(result.exit==0&&!result.timedOut&&result.stopped,"DOCX_PROBE_CHILD_EXIT_NONZERO");Require(File.Exists(Path.Combine(workspace,"output","probe-passed.json")));
  string stalled=Path.Combine(caseRoot,"timeout");PrivateDirectory(stalled);File.Copy(exe,Path.Combine(stalled,"docx-probe.exe"),false);
  var killed=Run(Path.Combine(stalled,"docx-probe.exe"),"--hang",stalled,3000);Require(killed.timedOut&&killed.stopped,"DOCX_TIMEOUT_SHUTDOWN_FAILED");
  Require(File.Exists(Path.Combine(stalled,"output","descendant.json")),"DOCX_TIMEOUT_DESCENDANT_NOT_OBSERVED");
  string normal=Path.Combine(caseRoot,"ordinary-appcontainer");PrivateDirectory(normal);File.Copy(exe,Path.Combine(normal,"docx-probe.exe"),false);
  bool ordinaryRejected=false;try{Run(Path.Combine(normal,"docx-probe.exe"),"--hang",normal,1000,false);}catch(InvalidOperationException e){ordinaryRejected=e.Message=="DOCX_LPAC_AAP_NOT_EXCLUDED";}
  Require(ordinaryRejected,"DOCX_ORDINARY_APPCONTAINER_NEGATIVE_CONTROL_FAILED");
  Require(Encoding.UTF8.GetString(ReadBounded(Path.Combine(normal,"shutdown.json"),65536)).Contains("\"stopped\":true"),"DOCX_NEGATIVE_CONTROL_SHUTDOWN_UNCONFIRMED");
  string report="{\"status\":\"SYNTHETIC_LPAC_PROBES_PASSED_LIBREOFFICE_NOT_QUALIFIED\",\"ordinaryAppContainerRejected\":true,\"semanticLpacChecksBeforeResume\":true,\"caseDirectory\":"+CaseJson()+",\"hostSha256\":\""+Hash(ReadBounded(System.Reflection.Assembly.GetExecutingAssembly().Location,32*1024*1024))+"\",\"peakJobMemoryBytes\":"+Math.Max(result.peak,killed.peak)+",\"stopped\":true}";
  WriteNew(Path.Combine(caseRoot,"qualification.json"),Encoding.UTF8.GetBytes(report));Console.WriteLine(report);
 }
 static IEnumerable<string> Files(string root){
  NoLinks(root);foreach(var file in Directory.GetFiles(root)){NoLinks(file);yield return file;}
  foreach(var dir in Directory.GetDirectories(root)){NoLinks(dir);foreach(var file in Files(dir))yield return file;}
 }
 static byte[] ReadDocumentStdin(){
  stage="document-stdin";using(var input=Console.OpenStandardInput())using(var output=new MemoryStream()){
   byte[] buffer=new byte[65536];int n;while((n=input.Read(buffer,0,buffer.Length))>0){Require(output.Length+n<=10*1024*1024);output.Write(buffer,0,n);}return output.ToArray();
  }
 }
 static void AssetDeadline(Stopwatch clock,int budget){Require(clock.ElapsedMilliseconds<budget,"DOCX_TRUSTED_ASSET_DEADLINE_EXPIRED");}
 static FileStream OpenAsset(string path){
  NoLinks(path);var stream=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read);
  try{FILE_INFO info;Win(GetFileInformationByHandle(stream.SafeFileHandle,out info));Require(info.links==1&&(info.attributes&(uint)FileAttributes.ReparsePoint)==0,"DOCX_ASSET_LINK_REJECTED");Require(stream.Length>=0&&stream.Length<=256L*1024*1024,"DOCX_ASSET_SIZE_REJECTED");return stream;}catch{stream.Dispose();throw;}
 }
 static string AssetHash(string path,Stopwatch clock,int budget){
  using(var input=OpenAsset(path))using(var sha=SHA256.Create()){
   var buffer=new byte[65536];int n;long count=0;
   while((n=input.Read(buffer,0,buffer.Length))>0){AssetDeadline(clock,budget);count+=n;Require(count<=256L*1024*1024,"DOCX_ASSET_SIZE_REJECTED");sha.TransformBlock(buffer,0,n,null,0);}
   Require(count==input.Length,"DOCX_ASSET_CHANGED_WHILE_READING");sha.TransformFinalBlock(new byte[0],0,0);return BitConverter.ToString(sha.Hash).Replace("-","").ToLowerInvariant();
  }
 }
 static string CopyAsset(string source,string destination,string expected,Stopwatch clock,int budget){
  AssetDeadline(clock,budget);NoLinks(Path.GetDirectoryName(destination));string copied;
  using(var input=OpenAsset(source))using(var output=new FileStream(destination,FileMode.CreateNew,FileAccess.Write,FileShare.None))using(var sha=SHA256.Create()){
   var buffer=new byte[65536];int n;long count=0;
   while((n=input.Read(buffer,0,buffer.Length))>0){AssetDeadline(clock,budget);count+=n;Require(count<=256L*1024*1024,"DOCX_ASSET_SIZE_REJECTED");output.Write(buffer,0,n);sha.TransformBlock(buffer,0,n,null,0);}
   Require(count==input.Length,"DOCX_ASSET_CHANGED_WHILE_READING");sha.TransformFinalBlock(new byte[0],0,0);copied=BitConverter.ToString(sha.Hash).Replace("-","").ToLowerInvariant();
   Require(expected==null||copied==expected,"DOCX_ASSET_SOURCE_HASH_MISMATCH");
   // Only recoverable public Office assets use a buffered flush. Evidence and
   // the final manifest still use durable WriteNew. Every destination is re-read
   // before manifest publication, and each conversion verifies its private copy.
   output.Flush();
  }
  Require(AssetHash(destination,clock,budget)==copied,"DOCX_ASSET_DESTINATION_HASH_MISMATCH");return copied;
 }
 static void AssetProgress(string phase,int copied,int total,Stopwatch clock){Console.WriteLine("{\"status\":\"DOCX_TRUSTED_ASSET_PROGRESS\",\"phase\":\""+phase+"\",\"files\":"+copied+",\"totalFiles\":"+total+",\"elapsedMs\":"+clock.ElapsedMilliseconds+"}");}
 static void PrepareOffice(string root,string fontFile,string licenseFile){
  var clock=Stopwatch.StartNew();stage="office-inventory";root=Path.GetFullPath(root).TrimEnd('\\');NoLinks(root);
  string soffice=Path.Combine(root,"program","soffice.com");ReadBounded(soffice,32*1024*1024);
  string version=FileVersionInfo.GetVersionInfo(soffice).ProductVersion;Require(version!=null&&version.StartsWith("26.8.3.",StringComparison.Ordinal),"DOCX_OFFICE_VERSION_MISMATCH");
  byte[] font=ReadBounded(fontFile,10*1024*1024),license=ReadBounded(licenseFile,65536);
  Require(Hash(font)=="63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e","DOCX_FONT_HASH_MISMATCH");
  Require(Hash(license)=="07fc70bfeb985cc1a87a8587d0a0c80bab11c86c9dc3fd95b6f0cb332f983e96","DOCX_FONT_LICENSE_HASH_MISMATCH");
  var files=new List<string>();long total=font.Length+license.Length;
  foreach(string file in Files(root)){AssetDeadline(clock,AssetPreparationBudget);Require(files.Count<19998,"DOCX_ASSET_COUNT_EXCEEDED");long size=new FileInfo(file).Length;Require(size>=0&&size<=256L*1024*1024,"DOCX_ASSET_SIZE_REJECTED");total+=size;Require(total<=2L*1024*1024*1024,"DOCX_ASSET_TOTAL_EXCEEDED");files.Add(file);}
  files.Sort(StringComparer.Ordinal);AssetProgress(stage,0,files.Count,clock);
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);ResourceGate(parent,total+WriteLimit);
  stage="office-private-staging";string caseRoot=MakeCase(),staged=Path.Combine(caseRoot,"office-runtime");PrivateDirectory(staged);
  var profile=new RuntimeProfile{root=staged,version=version,files=new Dictionary<string,string>()};int copied=0;
  foreach(string file in files){
   string relative=file.Substring(root.Length+1);string destination=Path.Combine(staged,relative);Directory.CreateDirectory(Path.GetDirectoryName(destination));
   profile.files.Add(relative.Replace('\\','/'),CopyAsset(file,destination,null,clock,AssetPreparationBudget));
   if(++copied%1000==0)AssetProgress(stage,copied,files.Count,clock);
  }
  stage="office-font-staging";string fonts=Path.Combine(staged,"share","fonts","truetype");Directory.CreateDirectory(fonts);
  WriteNew(Path.Combine(fonts,"ContratPro-NotoSansArabic.ttf"),font);WriteNew(Path.Combine(fonts,"ContratPro-NotoSansArabic.OFL.txt"),license);
  profile.files.Add("share/fonts/truetype/ContratPro-NotoSansArabic.ttf",Hash(font));profile.files.Add("share/fonts/truetype/ContratPro-NotoSansArabic.OFL.txt",Hash(license));
  stage="office-profile-publication";AssetDeadline(clock,AssetPreparationBudget);
  byte[] json;using(var memory=new MemoryStream()){new DataContractJsonSerializer(typeof(RuntimeProfile),new DataContractJsonSerializerSettings{UseSimpleDictionaryFormat=true}).WriteObject(memory,profile);json=memory.ToArray();}
  Require(json.Length<=4*1024*1024,"DOCX_PROFILE_SIZE_EXCEEDED");WriteNew(Path.Combine(caseRoot,"runtime-profile.json"),json);
  string report="{\"status\":\"PRIVATE_LIBREOFFICE_PROFILE_PREPARED_NOT_QUALIFIED\",\"revision\":\"win10-resource-lpac-v1\",\"caseDirectory\":"+CaseJson()+",\"profileSha256\":\""+Hash(json)+"\",\"files\":"+profile.files.Count+",\"elapsedMs\":"+clock.ElapsedMilliseconds+"}";
  WriteNew(Path.Combine(caseRoot,"office-preparation.json"),Encoding.UTF8.GetBytes(report));AssetProgress(stage,copied,files.Count,clock);Console.WriteLine(report);
 }

 // Pin each ancestor while staging with read-only sharing, including the
 // destination parents. Validate the directory object rather than its target.
 // Every leaf is opened with OPEN_REPARSE_POINT and inspected on the actual handle.
 sealed class StagingDirectories : IDisposable {
  readonly Dictionary<string,SafeFileHandle> handles = new Dictionary<string,SafeFileHandle>(StringComparer.OrdinalIgnoreCase);
  public void Pin(string directory) {
   string full = Path.GetFullPath(directory);
   if (handles.ContainsKey(full)) return;
   string parent = Path.GetDirectoryName(full);
   if (parent == null) LocalPath(full);
   else Pin(parent);
   Require(handles.Count < 20000,"DOCX_ASSET_DIRECTORY_LIMIT");
   using (SafeFileHandle handle = OpenWithoutFollowingLinks(full,0x80,1,IntPtr.Zero,3,0x02200000,IntPtr.Zero)) {
    Win(!handle.IsInvalid);
    FILE_INFO info;
    Win(GetFileInformationByHandle(handle,out info));
    Require((info.attributes & 0x410) == 0x10,"DOCX_ASSET_DIRECTORY_LINK_REJECTED");
    handles.Add(full,new SafeFileHandle(handle.DangerousGetHandle(),true));
    handle.SetHandleAsInvalid();
   }
  }
  public void Dispose() {
   foreach (var handle in handles.Values) handle.Dispose();
  }
 }
 static FileStream OpenPinnedAsset(string file) {
  SafeFileHandle handle = OpenWithoutFollowingLinks(file,0x80000000,1,IntPtr.Zero,3,0x00200000,IntPtr.Zero);
  try {
   Win(!handle.IsInvalid);
   FILE_INFO info;
   Win(GetFileInformationByHandle(handle,out info));
   Require(info.links == 1 && (info.attributes & 0x410) == 0,"DOCX_ASSET_LINK_REJECTED");
   ulong size = ((ulong)info.sizeHigh << 32) | info.sizeLow;
   Require(size <= 256UL*1024*1024,"DOCX_ASSET_SIZE_REJECTED");
   return new FileStream(handle,FileAccess.Read,65536,false);
  } catch { handle.Dispose(); throw; }
 }
 static string StreamAsset(FileStream input, FileStream output, byte[] buffer, Stopwatch clock) {
  using (var sha = SHA256.Create()) {
   long count = 0;
   int read;
   while ((read = input.Read(buffer,0,buffer.Length)) > 0) {
    AssetDeadline(clock,ConversionStagingBudget);
    count += read;
    Require(count <= 256L*1024*1024,"DOCX_ASSET_SIZE_REJECTED");
    if (output != null) output.Write(buffer,0,read);
    sha.TransformBlock(buffer,0,read,null,0);
   }
   Require(count == input.Length,"DOCX_ASSET_CHANGED_WHILE_READING");
   sha.TransformFinalBlock(new byte[0],0,0);
   return BitConverter.ToString(sha.Hash).Replace("-","").ToLowerInvariant();
  }
 }
 static void StageConversionAssets(RuntimeProfile profile,string[] sourceFiles,string runtime,Stopwatch clock) {
  var buffer = new byte[65536];
  using (var directories = new StagingDirectories()) {
   foreach (string source in sourceFiles) {
    AssetDeadline(clock,ConversionStagingBudget);
    string relative = source.Substring(profile.root.Length+1);
    string expected = profile.files[relative.Replace('\\','/')];
    string destination = Path.Combine(runtime,relative);
    string destinationParent = Path.GetDirectoryName(destination);
    Directory.CreateDirectory(destinationParent);
    directories.Pin(Path.GetDirectoryName(source));
    directories.Pin(destinationParent);
    using (var input = OpenPinnedAsset(source))
    using (var output = new FileStream(destination,FileMode.CreateNew,FileAccess.Write,FileShare.None,65536)) {
     Require(StreamAsset(input,output,buffer,clock) == expected,"DOCX_ASSET_SOURCE_HASH_MISMATCH");
    }
    using (var verify = OpenPinnedAsset(destination))
     Require(StreamAsset(verify,null,buffer,clock) == expected,"DOCX_ASSET_DESTINATION_HASH_MISMATCH");
   }
  }
 }
 static void ConvertDocument(string input,string profileFile,string expected){
  var stagingClock=Stopwatch.StartNew();stage="conversion-profile-validation";
  Require(expected.Length==64&&expected.All(c=>"0123456789abcdef".Contains(c)));byte[] profileBytes=ReadBounded(profileFile,4*1024*1024);Require(Hash(profileBytes)==expected);
  RuntimeProfile profile;using(var stream=new MemoryStream(profileBytes))profile=(RuntimeProfile)new DataContractJsonSerializer(typeof(RuntimeProfile),new DataContractJsonSerializerSettings{UseSimpleDictionaryFormat=true}).ReadObject(stream);
  Require(profile!=null&&!String.IsNullOrWhiteSpace(profile.version)&&profile.files!=null&&profile.files.Count>0&&profile.files.Count<=20000);
  profile.root=Path.GetFullPath(profile.root).TrimEnd('\\');Require(Directory.GetParent(profile.root)!=null);NoLinks(profile.root);
  Require(FileVersionInfo.GetVersionInfo(Path.Combine(profile.root,"program","soffice.com")).ProductVersion==profile.version);
  var sourceFiles=Files(profile.root).ToArray();Require(sourceFiles.Length==profile.files.Count);long total=0;
  foreach(var file in sourceFiles){string rel=file.Substring(profile.root.Length+1).Replace('\\','/');Require(profile.files.ContainsKey(rel),"DOCX_RUNTIME_MANIFEST_MISMATCH");long size=new FileInfo(file).Length;Require(size>=0&&size<=256L*1024*1024,"DOCX_ASSET_SIZE_REJECTED");total+=size;Require(total<=2L*1024*1024*1024,"DOCX_ASSET_TOTAL_EXCEEDED");AssetDeadline(stagingClock,ConversionStagingBudget);}
  byte[] document=input==null?ReadDocumentStdin():ReadBounded(input,10*1024*1024);Require(document.Length>=4&&document[0]==80&&document[1]==75);
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);ResourceGate(parent,total+document.Length+WriteLimit);
  stage="conversion-private-staging";string caseRoot=MakeCase(),workspace=Path.Combine(caseRoot,"job");PrivateDirectory(workspace);string runtime=Path.Combine(workspace,"runtime");Directory.CreateDirectory(runtime);
  StageConversionAssets(profile,sourceFiles,runtime,stagingClock);
  WriteNew(Path.Combine(caseRoot,"staging.json"),Encoding.UTF8.GetBytes("{\"files\":"+sourceFiles.Length+",\"elapsedMs\":"+stagingClock.ElapsedMilliseconds+",\"budgetMs\":"+ConversionStagingBudget+"}"));
  Directory.CreateDirectory(Path.Combine(workspace,"input"));Directory.CreateDirectory(Path.Combine(workspace,"profile"));WriteNew(Path.Combine(workspace,"input","contract.docx"),document);
  // The official console loader forwards to soffice.bin and can hide the
  // original child-creation error. Start that same hash-verified engine under
  // the broker's unchanged suspended LPAC and Job checks for this candidate.
  const string engineRelative = "program/soffice.bin";
  Require(profile.files.ContainsKey(engineRelative),"DOCX_OFFICE_ENGINE_BINDING_MISSING");
  string exe=Path.Combine(runtime,"program","soffice.bin");Require(File.Exists(exe));
  string userProfile=new Uri(Path.Combine(workspace,"profile")+Path.DirectorySeparatorChar).AbsoluteUri;
  string arguments=Quote("-env:UserInstallation="+userProfile)+" --headless --nologo --nodefault --nofirststartwizard --norestore --convert-to pdf:writer_pdf_Export --outdir "+Quote(Path.Combine(workspace,"output"))+" "+Quote(Path.Combine(workspace,"input","contract.docx"));
  RunResult result=Run(exe,arguments,workspace,30000);stage="conversion-engine-result";Require(result.stopped&&!result.timedOut&&result.exit==0,"DOCX_OFFICE_ENGINE_EXIT_REJECTED");
  byte[] pdf=ReadBounded(Path.Combine(workspace,"output","contract.pdf"),10*1024*1024);Require(pdf.Length>=8&&Encoding.ASCII.GetString(pdf,0,5)=="%PDF-");
  // Full PDF sanitization, byte/hash/metadata admission and publication remain in the existing application.
  string report="{\"status\":\"CONFINED_CONVERSION_COMPLETED_APPLICATION_ADMISSION_REQUIRED\",\"caseDirectory\":"+CaseJson()+",\"pdfSha256\":\""+Hash(pdf)+"\",\"bytes\":"+pdf.Length+",\"peakJobMemoryBytes\":"+result.peak+",\"stopped\":true}";
  WriteNew(Path.Combine(caseRoot,"conversion.json"),Encoding.UTF8.GetBytes(report));Console.WriteLine(report);
 }
 public static int Main(string[] args){
  try{
   Require(Environment.OSVersion.Platform==PlatformID.Win32NT&&IntPtr.Size==8);
   if(args.Length>=1&&(args[0]=="--probe"||args[0]=="--hang"))return Probe(args);
   if(args.Length==4&&args[0]=="--prepare-office"){PrepareOffice(args[1],args[2],args[3]);return 0;}
   if(args.Length==1&&args[0]=="--self-test"){
    Require(Marshal.SizeOf(typeof(STARTUPINFOEX))==112&&Marshal.SizeOf(typeof(SECURITY_CAPABILITIES))==24&&Marshal.SizeOf(typeof(EXTENDED_LIMIT))==144&&Marshal.SizeOf(typeof(ACCOUNTING_IO))==96&&Marshal.SizeOf(typeof(FILE_INFO))==52&&Marshal.SizeOf(typeof(GENERIC_MAPPING))==16);
    Require(Quote("a b")=="\"a b\"");Require(Quote("a\\")=="\"a\\\\\"");
    bool refused=false;try{Quote("bad\"arg");}catch{refused=true;}Require(refused);Require(Hash(Encoding.UTF8.GetBytes("abc"))=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    Console.WriteLine("{\"status\":\"NATIVE_PURE_SELF_TESTS_PASSED_NO_PROFILE_OR_CHILD\"}");return 0;
   }
   if((args.Length==3&&args[0]=="--qualify")||(args.Length==4&&args[0]=="--convert")||(args.Length==3&&args[0]=="--convert-stdin")){
    using(var mutex=new Mutex(false,"Local\\ContratPro.Docx.Native."+Hash(Encoding.UTF8.GetBytes(WindowsIdentity.GetCurrent().User.Value)))){
     bool held=false;try{try{held=mutex.WaitOne(0);}catch(AbandonedMutexException){held=true;throw new InvalidOperationException("PREVIOUS_JOB_INTERRUPTED_REVIEW_REQUIRED");}Require(held);if(args[0]=="--qualify")Qualify(args[1],args[2]);else if(args[0]=="--convert-stdin")ConvertDocument(null,args[1],args[2]);else ConvertDocument(args[1],args[2],args[3]);return 0;}finally{if(held)mutex.ReleaseMutex();}
    }
   }
   throw new InvalidOperationException("EXACT_ACTION_REQUIRED");
  }catch(Exception e){
   int code=e is System.ComponentModel.Win32Exception?((System.ComponentModel.Win32Exception)e).NativeErrorCode:0;
   string reason=e.Message;bool safe=reason!=null&&reason.Length<=96&&reason.StartsWith("DOCX_",StringComparison.Ordinal)&&reason.All(c=>(c>='A'&&c<='Z')||(c>='0'&&c<='9')||c=='_');
   if(!safe)reason="DOCX_NATIVE_OPERATION_FAILED";
   Console.WriteLine("{\"status\":\"DOCX_NATIVE_STOP_NO_FALLBACK\",\"stage\":\""+stage+"\",\"caseDirectory\":"+CaseJson()+",\"reason\":\""+reason+"\",\"nativeCode\":"+code+",\"hresult\":"+e.HResult+"}");return 1;
  }
 }
}
