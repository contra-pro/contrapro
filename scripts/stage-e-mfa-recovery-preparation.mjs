// Offline-only preparation helpers. No I/O, Auth client, network or automatic retries.
export function qrHtmlFromSdk(input){
 if(typeof input!=='string'||Buffer.byteLength(input)>1024*1024)throw Error('MFA_QR_INPUT_REJECTED');
 const prefix='data:image/svg+xml;utf-8,';
 const svg=input.startsWith(prefix)?input.slice(prefix.length):input;
 if(!/^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i.test(svg))throw Error('MFA_QR_INPUT_REJECTED');
 // The installed SDK prefixes raw SVG, so strip exactly that prefix then encode SVG once.
 const image=Buffer.from(svg,'utf8').toString('base64');
 return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:"><title>Private existing MFA factor</title><img alt="Private TOTP QR" src="data:image/svg+xml;base64,'+image+'">';
}
export function factorRecoveryPath(s){
 if(s.binding_matches!==true||s.candidate_auth_user_count!==1||s.target_agency_count!==1||s.candidate_is_test_founder!==false||s.candidate_active_membership_count!==0||s.candidate_mapping_count!==0)return 'STOP_IDENTITY_OR_AUTHORITY';
 if(s.factor_count!==1||s.other_factor_count!==0)return 'STOP_FACTOR_INVENTORY';
 if(s.unverified_totp_count===1&&s.verified_totp_count===0)return 'VERIFY_EXISTING_UNVERIFIED_TOTP_AFTER_AUTHORIZATION';
 if(s.verified_totp_count===1&&s.unverified_totp_count===0)return 'CHALLENGE_EXISTING_VERIFIED_TOTP_AFTER_AUTHORIZATION';
 return 'STOP_FACTOR_STATE';
}
export function totpCorrectionPlan({phase,code,localAttempt=1,remoteAttempts=0,operation,httpStatus,authCode,ownerConfirmed=false,factorStateRechecked=false}){
 if(phase==='local')return /^[0-9]{6}$/.test(code??'')?'ACCEPT_LOCAL_FORMAT':localAttempt<3?'ASK_LOCAL_CORRECTION_NO_NETWORK':'STOP_LOCAL_LIMIT';
 // A proposal, not an executor. A new remote attempt always needs explicit owner confirmation.
 if(phase==='remote'&&remoteAttempts===1&&operation==='verify'&&[400,401,403,422].includes(httpStatus)&&authCode==='mfa_verification_failed'&&ownerConfirmed&&factorStateRechecked)return 'OWNER_CONFIRMED_NEW_CHALLENGE_SAME_FACTOR';
 return 'STOP_NO_AUTOMATIC_RETRY';
}
