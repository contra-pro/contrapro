// Platform Admin Email OTP only. Independent of six-digit TOTP and agency login.
export const platformEmailOtpLength=8;
export const platformEmailOtpPattern=`[0-9]{${platformEmailOtpLength}}`;
export function isPlatformEmailOtp(value:unknown):value is string{
 return typeof value==="string"&&value.length===platformEmailOtpLength&&/^[0-9]+$/.test(value);
}
