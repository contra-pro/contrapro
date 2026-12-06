// Native candidate, not activated in the web application. .NET Framework 4.x, no downloaded packages.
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
 [DllImport("advapi32.dll",SetLastError=true)]static extern bool OpenProcessToken(IntPtr process,uint access,out IntPtr token);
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

 [DataContract] public sealed class RuntimeProfile {
  [DataMember]public string root;[DataMember]public string version;[DataMember]public Dictionary<string,string> files;
 }
 static void Require(bool condition){if(!condition)throw new InvalidOperationException("DOCX_NATIVE_GUARD");}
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
 static void VerifyToken(IntPtr process,IntPtr expectedSid){
  IntPtr token;Win(OpenProcessToken(process,8,out token));try{
   Require(TokenNumber(token,29)==1);Require(TokenNumber(token,46)==1); // AppContainer AND LPAC, no silent downgrade.
   uint n;GetTokenInformation(token,30,IntPtr.Zero,0,out n);Require(n>=4&&n<65536);IntPtr caps=Marshal.AllocHGlobal((int)n);
   try{Win(GetTokenInformation(token,30,caps,n,out n));Require(Marshal.ReadInt32(caps)==0);}finally{Marshal.FreeHGlobal(caps);}
   GetTokenInformation(token,31,IntPtr.Zero,0,out n);Require(n>=IntPtr.Size&&n<65536);IntPtr identity=Marshal.AllocHGlobal((int)n);
   try{Win(GetTokenInformation(token,31,identity,n,out n));Require(new SecurityIdentifier(Marshal.ReadIntPtr(identity)).Equals(new SecurityIdentifier(expectedSid)));}finally{Marshal.FreeHGlobal(identity);}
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
  Require(s.availablePhysical>=2UL*1024*1024*1024);Require(disk>=10L*1024*1024*1024+extra);
 }
 sealed class RunResult { public uint exit;public bool timedOut,stopped;public ulong peak;public long milliseconds;public int diagnosticBytes; }
 static RunResult Run(string executable,string arguments,string workspace,int timeout){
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
   optOut=Marshal.AllocHGlobal(4);Marshal.WriteInt32(optOut,1);Win(UpdateProcThreadAttribute(attributes,0,new IntPtr(0x2000f),optOut,new IntPtr(4),IntPtr.Zero,IntPtr.Zero));
   handles=Marshal.AllocHGlobal(IntPtr.Size*2);Marshal.WriteIntPtr(handles,0,nul);Marshal.WriteIntPtr(handles,IntPtr.Size,pipeWrite);
   Win(UpdateProcThreadAttribute(attributes,0,new IntPtr(0x20002),handles,new IntPtr(IntPtr.Size*2),IntPtr.Zero,IntPtr.Zero));
   string windows=Environment.GetFolderPath(Environment.SpecialFolder.Windows),profile=Path.Combine(workspace,"profile");
   var values=new SortedDictionary<string,string>(StringComparer.OrdinalIgnoreCase){{"SystemRoot",windows},{"WINDIR",windows},{"PATH",Path.Combine(windows,"System32")+";"+Path.GetDirectoryName(executable)},{"TEMP",Path.Combine(workspace,"tmp")},{"TMP",Path.Combine(workspace,"tmp")},{"USERPROFILE",profile},{"LOCALAPPDATA",profile},{"APPDATA",profile}};
   env=Marshal.StringToHGlobalUni(String.Join("\0",values.Select(x=>x.Key+"="+x.Value).ToArray())+"\0\0");
   var startup=new STARTUPINFOEX();startup.info.cb=Marshal.SizeOf(typeof(STARTUPINFOEX));startup.info.flags=0x100;startup.info.stdin=nul;startup.info.stdout=pipeWrite;startup.info.stderr=pipeWrite;startup.attributes=attributes;
   stage="suspended-launch";Win(CreateProcess(executable,new StringBuilder(Quote(executable)+" "+arguments),IntPtr.Zero,IntPtr.Zero,true,0x80000|0x400|0x4|0x8000000,env,workspace,ref startup,out process));started=true;
   WriteNew(Path.Combine(workspace,"launch.json"),Encoding.UTF8.GetBytes("{\"pid\":"+process.pid+",\"parentPid\":"+Process.GetCurrentProcess().Id+",\"suspendedAtCapture\":true}"));
   Win(AssignProcessToJobObject(job,process.process));assigned=true;bool contained;Win(IsProcessInJob(process.process,job,out contained));Require(contained);
   stage="token-verification";VerifyToken(process.process,sid);CloseHandle(pipeWrite);pipeWrite=IntPtr.Zero;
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
   var final=GetJob<EXTENDED_LIMIT>(job,9);return new RunResult{exit=exit,timedOut=timeoutReached,stopped=true,peak=final.peakJobMemory.ToUInt64(),milliseconds=clock.ElapsedMilliseconds,diagnosticBytes=log.Length};
  }finally{
   // Never resume or continue after a failed attribute/token/job assertion.
   if(started){if(assigned&&job!=IntPtr.Zero)TerminateJobObject(job,93);else TerminateProcess(process.process,93);WaitForSingleObject(process.process,5000);}
   if(diagnosticStream!=null)diagnosticStream.Dispose();bool drained=true;if(diagnostics!=null){try{drained=diagnostics.Wait(5000);}catch(AggregateException){drained=true;}}
   if(process.thread!=IntPtr.Zero)CloseHandle(process.thread);if(process.process!=IntPtr.Zero)CloseHandle(process.process);
   if(job!=IntPtr.Zero)CloseHandle(job);if(pipeRead!=IntPtr.Zero)CloseHandle(pipeRead);if(pipeWrite!=IntPtr.Zero)CloseHandle(pipeWrite);if(nul!=IntPtr.Zero&&nul!=new IntPtr(-1))CloseHandle(nul);
   if(attributes!=IntPtr.Zero){if(attributesInitialized)DeleteProcThreadAttributeList(attributes);Marshal.FreeHGlobal(attributes);}foreach(IntPtr p in new[]{security,optOut,handles,env})if(p!=IntPtr.Zero)Marshal.FreeHGlobal(p);
   if(sid!=IntPtr.Zero)FreeSid(sid);
   Require(drained);
  }
 }
 static bool DeniedRead(string file){try{File.ReadAllBytes(file);return false;}catch(UnauthorizedAccessException){return true;}}
 static bool DeniedConnect(IPAddress ip,int port){using(var socket=new Socket(ip.AddressFamily,SocketType.Stream,ProtocolType.Tcp)){try{var pending=socket.BeginConnect(ip,port,null,null);if(!pending.AsyncWaitHandle.WaitOne(1000))return false;socket.EndConnect(pending);return false;}catch(SocketException e){return e.SocketErrorCode==SocketError.AccessDenied;}}}
 static int Probe(string[] args){
  // This branch is unusable as a normal-token worker.
  IntPtr token;Win(OpenProcessToken(Process.GetCurrentProcess().Handle,8,out token));try{Require(TokenNumber(token,29)==1&&TokenNumber(token,46)==1);}finally{CloseHandle(token);}
  if(args[0]=="--hang"){Thread.Sleep(Timeout.Infinite);return 99;}
  bool denied=DeniedRead(args[1]),network=DeniedConnect(IPAddress.Loopback,Int32.Parse(args[2]));
  bool immutable=false;try{File.WriteAllText(Path.Combine("input","tampered.txt"),"synthetic");}catch(UnauthorizedAccessException){immutable=true;}
  Require(denied&&network&&immutable);WriteNew(Path.Combine("output","probe-passed.json"),Encoding.UTF8.GetBytes("{\"fileDenied\":true,\"loopbackDenied\":true,\"inputImmutable\":true}"));return 0;
 }
 static void Qualify(){
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);ResourceGate(parent,16*1024*1024);
  string caseRoot=MakeCase(),workspace=Path.Combine(caseRoot,"probe");PrivateDirectory(workspace);Directory.CreateDirectory(Path.Combine(workspace,"input"));
  string canary=Path.Combine(caseRoot,"outside-canary.txt");WriteNew(canary,Encoding.UTF8.GetBytes("SYNTHETIC-NO-CUSTOMER-DATA"));
  string exe=Path.Combine(workspace,"docx-probe.exe");File.Copy(System.Reflection.Assembly.GetExecutingAssembly().Location,exe,false);
  var listener=new TcpListener(IPAddress.Loopback,0);listener.Start();RunResult result;
  try{int port=((IPEndPoint)listener.LocalEndpoint).Port;result=Run(exe,"--probe "+Quote(canary)+" "+port,workspace,30000);}finally{listener.Stop();}
  Require(result.exit==0&&!result.timedOut&&result.stopped);Require(File.Exists(Path.Combine(workspace,"output","probe-passed.json")));
  string stalled=Path.Combine(caseRoot,"timeout");PrivateDirectory(stalled);File.Copy(exe,Path.Combine(stalled,"docx-probe.exe"),false);
  var killed=Run(Path.Combine(stalled,"docx-probe.exe"),"--hang",stalled,1000);Require(killed.timedOut&&killed.stopped);
  string report="{\"status\":\"SYNTHETIC_LPAC_PROBES_PASSED_LIBREOFFICE_NOT_QUALIFIED\",\"caseDirectory\":"+CaseJson()+",\"hostSha256\":\""+Hash(ReadBounded(System.Reflection.Assembly.GetExecutingAssembly().Location,32*1024*1024))+"\",\"peakJobMemoryBytes\":"+Math.Max(result.peak,killed.peak)+",\"stopped\":true}";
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
 static void PrepareOffice(string root,string fontFile,string licenseFile){
  stage="office-resource-staging";root=Path.GetFullPath(root).TrimEnd('\\');NoLinks(root);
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
  foreach(string file in Files(staged)){Require(profile.files.Count<20000&&clock.ElapsedMilliseconds<120000);profile.files.Add(file.Substring(staged.Length+1).Replace('\\','/'),Hash(ReadBounded(file,256*1024*1024)));}
  byte[] json;using(var memory=new MemoryStream()){new DataContractJsonSerializer(typeof(RuntimeProfile),new DataContractJsonSerializerSettings{UseSimpleDictionaryFormat=true}).WriteObject(memory,profile);json=memory.ToArray();}
  Require(json.Length<=4*1024*1024);string path=Path.Combine(caseRoot,"runtime-profile.json");WriteNew(path,json);
  string report="{\"status\":\"PRIVATE_LIBREOFFICE_PROFILE_PREPARED_NOT_QUALIFIED\",\"caseDirectory\":"+CaseJson()+",\"profileSha256\":\""+Hash(json)+"\",\"files\":"+profile.files.Count+"}";
  WriteNew(Path.Combine(caseRoot,"office-preparation.json"),Encoding.UTF8.GetBytes(report));Console.WriteLine(report);
 }
 static void ConvertDocument(string input,string profileFile,string expected){
  Require(expected.Length==64&&expected.All(c=>"0123456789abcdef".Contains(c)));byte[] profileBytes=ReadBounded(profileFile,4*1024*1024);Require(Hash(profileBytes)==expected);
  RuntimeProfile profile;using(var stream=new MemoryStream(profileBytes))profile=(RuntimeProfile)new DataContractJsonSerializer(typeof(RuntimeProfile),new DataContractJsonSerializerSettings{UseSimpleDictionaryFormat=true}).ReadObject(stream);
  Require(profile!=null&&!String.IsNullOrWhiteSpace(profile.version)&&profile.files!=null&&profile.files.Count>0&&profile.files.Count<=20000);
  profile.root=Path.GetFullPath(profile.root).TrimEnd('\\');Require(Directory.GetParent(profile.root)!=null);NoLinks(profile.root);
  Require(FileVersionInfo.GetVersionInfo(Path.Combine(profile.root,"program","soffice.com")).ProductVersion==profile.version);
  var sourceFiles=Files(profile.root).ToArray();Require(sourceFiles.Length==profile.files.Count);long total=0;
  foreach(var file in sourceFiles){string rel=file.Substring(Path.GetFullPath(profile.root).TrimEnd('\\').Length+1).Replace('\\','/');Require(profile.files.ContainsKey(rel));byte[] bytes=ReadBounded(file,256*1024*1024);Require(Hash(bytes)==profile.files[rel]);total+=bytes.Length;Require(total<=2L*1024*1024*1024);}
  byte[] document=input==null?ReadDocumentStdin():ReadBounded(input,10*1024*1024);Require(document.Length>=4&&document[0]==80&&document[1]==75);
  string parent=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),RootName);ResourceGate(parent,total+document.Length+WriteLimit);
  string caseRoot=MakeCase(),workspace=Path.Combine(caseRoot,"job");PrivateDirectory(workspace);string runtime=Path.Combine(workspace,"runtime");Directory.CreateDirectory(runtime);
  foreach(var file in sourceFiles){string rel=file.Substring(Path.GetFullPath(profile.root).TrimEnd('\\').Length+1);string destination=Path.Combine(runtime,rel);Directory.CreateDirectory(Path.GetDirectoryName(destination));File.Copy(file,destination,false);Require(Hash(ReadBounded(destination,256*1024*1024))==profile.files[rel.Replace('\\','/')]);}
  Directory.CreateDirectory(Path.Combine(workspace,"input"));Directory.CreateDirectory(Path.Combine(workspace,"profile"));WriteNew(Path.Combine(workspace,"input","contract.docx"),document);
  string exe=Path.Combine(runtime,"program","soffice.com");Require(File.Exists(exe));
  string userProfile=new Uri(Path.Combine(workspace,"profile")+Path.DirectorySeparatorChar).AbsoluteUri;
  string arguments=Quote("-env:UserInstallation="+userProfile)+" --headless --nologo --nodefault --nofirststartwizard --norestore --convert-to pdf:writer_pdf_Export --outdir "+Quote(Path.Combine(workspace,"output"))+" "+Quote(Path.Combine(workspace,"input","contract.docx"));
  RunResult result=Run(exe,arguments,workspace,30000);Require(result.exit==0&&!result.timedOut&&result.stopped);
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
    Require(Marshal.SizeOf(typeof(STARTUPINFOEX))==112&&Marshal.SizeOf(typeof(SECURITY_CAPABILITIES))==24&&Marshal.SizeOf(typeof(EXTENDED_LIMIT))==144&&Marshal.SizeOf(typeof(ACCOUNTING_IO))==96&&Marshal.SizeOf(typeof(FILE_INFO))==52);
    Require(Quote("a b")=="\"a b\"");Require(Quote("a\\")=="\"a\\\\\"");
    bool refused=false;try{Quote("bad\"arg");}catch{refused=true;}Require(refused);Require(Hash(Encoding.UTF8.GetBytes("abc"))=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    Console.WriteLine("{\"status\":\"NATIVE_PURE_SELF_TESTS_PASSED_NO_PROFILE_OR_CHILD\"}");return 0;
   }
   if((args.Length==1&&args[0]=="--qualify")||(args.Length==4&&args[0]=="--convert")||(args.Length==3&&args[0]=="--convert-stdin")){
    using(var mutex=new Mutex(false,"Local\\ContratPro.Docx.Native."+Hash(Encoding.UTF8.GetBytes(WindowsIdentity.GetCurrent().User.Value)))){
     bool held=false;try{try{held=mutex.WaitOne(0);}catch(AbandonedMutexException){held=true;throw new InvalidOperationException("PREVIOUS_JOB_INTERRUPTED_REVIEW_REQUIRED");}Require(held);if(args[0]=="--qualify")Qualify();else if(args[0]=="--convert-stdin")ConvertDocument(null,args[1],args[2]);else ConvertDocument(args[1],args[2],args[3]);return 0;}finally{if(held)mutex.ReleaseMutex();}
    }
   }
   throw new InvalidOperationException("EXACT_ACTION_REQUIRED");
  }catch(Exception e){int code=e is System.ComponentModel.Win32Exception?((System.ComponentModel.Win32Exception)e).NativeErrorCode:0;Console.WriteLine("{\"status\":\"DOCX_NATIVE_STOP_NO_FALLBACK\",\"stage\":\""+stage+"\",\"caseDirectory\":"+CaseJson()+",\"nativeCode\":"+code+",\"hresult\":"+e.HResult+"}");return 1;}
 }
}
