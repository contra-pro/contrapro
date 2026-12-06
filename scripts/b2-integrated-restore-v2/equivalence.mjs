import assert from 'node:assert/strict';
export const previousPackageSha256='16f2c9c9f4dfbbbf4ff46c80951a1b42abfee5dee8bc0abf6f895052c5cc74b7';
export const previousProfileSha256='da773e82dd34c996ecd250857d5f6cb95c0d4e496e1571d31bd5484e6a66808d';
export const bindingExclusions=['packageHash','provenance.previousIntegratedPackageSha256','provenance.previousIntegratedProfileSha256'];
export function assertSemanticEquivalent(previous,next,nextPackageHash){
 assert.equal(previous.packageHash,previousPackageSha256);assert.equal(next.packageHash,nextPackageHash);
 assert.equal(next.provenance.previousIntegratedPackageSha256,previousPackageSha256);assert.equal(next.provenance.previousIntegratedProfileSha256,previousProfileSha256);
 assert(!Object.hasOwn(previous.provenance,'previousIntegratedPackageSha256'));assert(!Object.hasOwn(previous.provenance,'previousIntegratedProfileSha256'));
 const a=structuredClone(previous),b=structuredClone(next);delete a.packageHash;delete b.packageHash;delete b.provenance.previousIntegratedPackageSha256;delete b.provenance.previousIntegratedProfileSha256;
 // Only the three named bindings can differ. Roles, grants, SQL expectations,
 // privacy/provider boundaries, approvals, isolation and Stage D cannot differ.
 assert.deepEqual(a,b,'B2 semantic contract drift');
}
