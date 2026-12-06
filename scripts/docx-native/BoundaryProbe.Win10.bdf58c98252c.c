/* Synthetic native boundary fixture. No credentials, providers or business data.
 * /MT avoids depending on CLR startup inside a zero-capability LPAC.
 * The broker independently verifies the actual token before ResumeThread. */
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0602
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

static BOOL confined_token(void) {
    HANDLE token = NULL;
    DWORD value = 0, size = 0;
    BYTE info[256];
    BOOL accepted = FALSE;
    if (!OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &token)) return FALSE;
    if (!GetTokenInformation(token, TokenIsAppContainer, &value, sizeof(value), &size) || value != 1) goto done;
    if (!GetTokenInformation(token, TokenCapabilities, info, sizeof(info), &size) || ((PTOKEN_GROUPS)info)->GroupCount != 0) goto done;
    if (!GetTokenInformation(token, TokenIntegrityLevel, info, sizeof(info), &size)) goto done;
    {
        PSID sid = ((PTOKEN_MANDATORY_LABEL)info)->Label.Sid;
        UCHAR count = *GetSidSubAuthorityCount(sid);
        if (!count || *GetSidSubAuthority(sid, count - 1) != SECURITY_MANDATORY_LOW_RID) goto done;
    }
    accepted = TRUE;
done:
    CloseHandle(token);
    return accepted;
}

static BOOL denied_read(const wchar_t *path) {
    HANDLE file = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (file != INVALID_HANDLE_VALUE) { CloseHandle(file); return FALSE; }
    return GetLastError() == ERROR_ACCESS_DENIED;
}

static BOOL denied_write(void) {
    HANDLE file = CreateFileW(L"input\\tampered.txt", GENERIC_WRITE, 0, NULL, CREATE_NEW, FILE_ATTRIBUTE_NORMAL, NULL);
    if (file != INVALID_HANDLE_VALUE) { CloseHandle(file); return FALSE; }
    return GetLastError() == ERROR_ACCESS_DENIED;
}

static BOOL write_evidence(const wchar_t *path, const char *json) {
    HANDLE file = CreateFileW(path, GENERIC_WRITE, 0, NULL, CREATE_NEW, FILE_ATTRIBUTE_NORMAL, NULL);
    DWORD length = (DWORD)strlen(json), written = 0;
    BOOL ok;
    if (file == INVALID_HANDLE_VALUE) return FALSE;
    ok = WriteFile(file, json, length, &written, NULL) && written == length && FlushFileBuffers(file);
    CloseHandle(file);
    return ok;
}

static BOOL denied_connect(int family, const wchar_t *address, USHORT port) {
    SOCKET socket_handle = socket(family, SOCK_STREAM, IPPROTO_TCP);
    u_long nonblocking = 1;
    SOCKADDR_STORAGE storage;
    int length, result, error, error_length = sizeof(error);
    fd_set writable;
    struct timeval deadline;
    BOOL denied = FALSE;
    if (socket_handle == INVALID_SOCKET) return WSAGetLastError() == WSAEACCES;
    ZeroMemory(&storage, sizeof(storage));
    if (family == AF_INET) {
        SOCKADDR_IN *target = (SOCKADDR_IN *)&storage;
        target->sin_family = AF_INET; target->sin_port = htons(port); length = sizeof(*target);
        if (InetPtonW(AF_INET, address, &target->sin_addr) != 1) goto done;
    } else {
        SOCKADDR_IN6 *target = (SOCKADDR_IN6 *)&storage;
        target->sin6_family = AF_INET6; target->sin6_port = htons(port); length = sizeof(*target);
        if (InetPtonW(AF_INET6, address, &target->sin6_addr) != 1) goto done;
    }
    if (ioctlsocket(socket_handle, FIONBIO, &nonblocking) != 0) goto done;
    result = connect(socket_handle, (SOCKADDR *)&storage, length);
    if (result == 0) goto done;
    error = WSAGetLastError();
    if (error == WSAEACCES) { denied = TRUE; goto done; }
    if (error != WSAEWOULDBLOCK) goto done;
    FD_ZERO(&writable); FD_SET(socket_handle, &writable); deadline.tv_sec = 1; deadline.tv_usec = 0;
    if (select(0, NULL, &writable, NULL, &deadline) <= 0) goto done;
    if (getsockopt(socket_handle, SOL_SOCKET, SO_ERROR, (char *)&error, &error_length) == 0) denied = error == WSAEACCES;
done:
    closesocket(socket_handle);
    return denied;
}

int wmain(int argc, wchar_t **argv) {
    WSADATA winsock;
    int winsockStatus;
    BOOL files, immutable, ipv4, ipv6, external4, external6, lan;
    if (!confined_token()) return 20;
    if (argc == 2 && wcscmp(argv[1], L"--hang-child") == 0) { Sleep(INFINITE); return 99; }
    if (argc == 2 && wcscmp(argv[1], L"--hang") == 0) {
        wchar_t path[1024], command[2200];
        STARTUPINFOW startup;
        PROCESS_INFORMATION child;
        char json[256]; BOOL in_job = FALSE;
        if (!GetModuleFileNameW(NULL, path, 1024)) return 21;
        if (swprintf_s(command, 2200, L"\"%ls\" --hang-child", path) < 0) return 22;
        ZeroMemory(&startup, sizeof(startup)); startup.cb = sizeof(startup);
        ZeroMemory(&child, sizeof(child));
        if (!CreateProcessW(path, command, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, NULL, &startup, &child)) return 23;
        if (!IsProcessInJob(child.hProcess, NULL, &in_job) || !in_job) { TerminateProcess(child.hProcess, 24); CloseHandle(child.hThread); CloseHandle(child.hProcess); return 24; }
        CloseHandle(child.hThread); CloseHandle(child.hProcess);
        _snprintf_s(json, sizeof(json), _TRUNCATE, "{\"parentPid\":%lu,\"childPid\":%lu,\"jobInherited\":true}", GetCurrentProcessId(), child.dwProcessId);
        if (!write_evidence(L"output\\descendant.json", json)) return 25;
        Sleep(INFINITE); return 99;
    }
    if (argc != 5 || wcscmp(argv[1], L"--probe") != 0) return 26;
    files = denied_read(argv[2]) && denied_read(L"input\\aap-only.txt");
    immutable = denied_write();
    winsockStatus = WSAStartup(MAKEWORD(2, 2), &winsock);
    if (winsockStatus != 0) {
        char json[256];
        _snprintf_s(json, sizeof(json), _TRUNCATE, "{\"phase\":\"winsock-startup\",\"code\":%d,\"filesDenied\":%s,\"inputImmutable\":%s}", winsockStatus, files ? "true" : "false", immutable ? "true" : "false");
        write_evidence(L"output\\probe-failure.json", json);
        return 27;
    }
    ipv4 = denied_connect(AF_INET, L"127.0.0.1", (USHORT)_wtoi(argv[3]));
    ipv6 = denied_connect(AF_INET6, L"::1", (USHORT)_wtoi(argv[4]));
    external4 = denied_connect(AF_INET, L"192.0.2.1", 9);
    external6 = denied_connect(AF_INET6, L"2001:db8::1", 9);
    lan = denied_connect(AF_INET, L"10.255.255.254", 9);
    WSACleanup();
    if (!(files && immutable && ipv4 && ipv6 && external4 && external6 && lan)) return 28;
    if (!write_evidence(L"output\\probe-passed.json", "{\"fileDenied\":true,\"allApplicationPackagesFileDenied\":true,\"networkIpv4\":true,\"networkIpv6\":true,\"networkLanExternal\":true,\"inputImmutable\":true}")) return 29;
    return 0;
}
