// Shared, bounded diagnostic contract. Never serialize provider messages, headers, URLs or payloads.
const operations=["configuration","issuer-login","issuer-peek","issuer-begin","issuer-sent","issuer-failed","issuer-resend","issuer-claim","issuer-invalid","issuer-complete","proof-status","auth-user","auth-claims","auth-password","auth-send","auth-verify","auth-logout","challenge-state","state-read","client-state","client-login","client-verify","client-resend","client-logout"] as const;
type Operation=typeof operations[number];
const codes=new Set(["server_key_missing","server_key_invalid","claims_rejected","invalid_response","network_or_response_failure","unclassified","invalid_credentials","email_not_confirmed","user_banned","email_address_invalid","email_address_not_authorized","email_provider_disabled","otp_expired","otp_disabled","over_email_send_rate_limit","over_request_rate_limit","request_timeout","unexpected_failure","validation_failed","bad_jwt","session_not_found","user_not_found","refresh_token_not_found","refresh_token_already_used","AuthSessionMissingError"]);
const states=["sending","waiting","verifying","verified","failed","revoked"] as const;
export type EmailDiagnostic={operation:Operation;httpStatus?:number;code?:string;state?:typeof states[number]};
export function emailDiagnostic(operation:Operation,details:{httpStatus?:unknown;code?:unknown;state?:unknown}={}):EmailDiagnostic{
 const d:EmailDiagnostic={operation:operations.includes(operation)?operation:"configuration"};
 if(Number.isInteger(details.httpStatus)&&Number(details.httpStatus)>=100&&Number(details.httpStatus)<=599)d.httpStatus=Number(details.httpStatus);
 if(typeof details.code==="string")d.code=codes.has(details.code)||/^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(details.code)?details.code:"unclassified";
 if(states.includes(details.state as typeof states[number]))d.state=details.state as typeof states[number];
 return d;
}
export function parseEmailDiagnostic(value:unknown):EmailDiagnostic|null{
 if(!value||typeof value!=="object"||!("operation"in value)||!operations.includes(value.operation as Operation))return null;
 return emailDiagnostic(value.operation as Operation,value as EmailDiagnostic);
}
