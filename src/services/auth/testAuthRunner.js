/* global process, Buffer */
// Automated Test Runner for Authentication Utilities (tokenUtils)
// Validates cryptographic safety, signature structures, and session lifecycles

import {
  createJWT,
  decodeJWT,
  verifyJWT,
  isTokenExpired,
  getTokenExpiresIn,
  hashToken,
  generateSessionId,
  extractTokenFromHeader,
  shouldRefreshToken,
  isValidTokenStructure
} from './tokenUtils.js';

// Setup polyfill for older node runtimes lacking global btoa/atob
if (typeof btoa === 'undefined') {
  globalThis.btoa = (str) => Buffer.from(str, 'binary').toString('base64');
}
if (typeof atob === 'undefined') {
  globalThis.atob = (str) => Buffer.from(str, 'base64').toString('binary');
}

const runTests = () => {
  console.log("==================================================");
  console.log("🔒 RUNNING AUTHENTICATION SECURITY UNIT TESTS");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  const assert = (name, condition, details = "") => {
    if (condition) {
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${name} ${details}`);
      failed++;
    }
  };

  try {
    // ----------------------------------------------------
    // Test 1: Session ID Generation
    // ----------------------------------------------------
    const sid1 = generateSessionId();
    const sid2 = generateSessionId();
    assert("Session IDs should be unique strings starting with session_", 
      typeof sid1 === 'string' && sid1.startsWith('session_') && sid1 !== sid2,
      `Generated ID: ${sid1} and ${sid2}`
    );

    // ----------------------------------------------------
    // Test 2: Token Hashing
    // ----------------------------------------------------
    const rawToken = "super-secret-token-sample";
    const hashed = hashToken(rawToken);
    assert("Token Hashing should successfully obfuscate and truncate raw tokens", 
      typeof hashed === 'string' && hashed.length === 32 && hashed !== rawToken,
      `Hashed value: ${hashed}`
    );

    // ----------------------------------------------------
    // Test 3: JWT Token Creation & Structure Validation
    // ----------------------------------------------------
    const payload = {
      uid: "user-123-abc",
      email: "staff@medistore.com",
      role: "staff",
      permissions: ["inventory.read", "billing.create"]
    };

    const token = createJWT(payload);
    assert("JWT token should be generated as a string", typeof token === 'string');
    assert("JWT token structure validation should recognize generated token", isValidTokenStructure(token));
    assert("JWT token structure validation should reject invalid format", !isValidTokenStructure("invalid_token_format"));

    // ----------------------------------------------------
    // Test 4: Decoding and Payload Verification
    // ----------------------------------------------------
    const decoded = decodeJWT(token);
    assert("Decoded payload UID should match source payload", decoded && decoded.uid === payload.uid);
    assert("Decoded payload role should match source payload", decoded && decoded.role === payload.role);
    assert("Decoded token should contain issuer parameter", decoded && decoded.iss === 'medical-store-auth');
    assert("Decoded token should contain audience parameter", decoded && decoded.aud === 'medical-store-app');

    // ----------------------------------------------------
    // Test 5: Verify JWT Signature Validity
    // ----------------------------------------------------
    const verification = verifyJWT(token);
    assert("Verification should succeed for a freshly signed token", verification.isValid === true && verification.error === null);
    assert("Verification should fail for altered tokens", verifyJWT(token + "alteration").isValid === false);

    // ----------------------------------------------------
    // Test 6: Expiration Mechanics
    // ----------------------------------------------------
    assert("Fresh token should not be expired", !isTokenExpired(token));
    
    const expiresIn = getTokenExpiresIn(token);
    assert("Fresh token should have positive expiration seconds remaining", typeof expiresIn === 'number' && expiresIn > 20000);

    // Create an explicitly expired token (expiresIn = -10 seconds)
    const expiredToken = createJWT(payload, -10);
    assert("Expired token should be recognized as expired", isTokenExpired(expiredToken));
    assert("Expired token verification should fail", verifyJWT(expiredToken).isValid === false && verifyJWT(expiredToken).error === 'Token expired');
    assert("Expired token expiration seconds should be 0", getTokenExpiresIn(expiredToken) === 0);

    // ----------------------------------------------------
    // Test 7: Token Refresh Buffering
    // ----------------------------------------------------
    assert("Fresh token should not flag for immediate refresh", !shouldRefreshToken(token));
    
    // Create token expiring in 2 minutes (120 seconds), standard buffer is 5 minutes
    const lowBufferToken = createJWT(payload, 120);
    assert("Token expiring soon should flag for token refresh", shouldRefreshToken(lowBufferToken));

    // ----------------------------------------------------
    // Test 8: Extracting token from Auth headers
    // ----------------------------------------------------
    const authHeaderVal = "Bearer sample_token_payload_string";
    const extracted = extractTokenFromHeader(authHeaderVal);
    assert("Extract Token should pull token without Bearer prefix", extracted === "sample_token_payload_string");
    assert("Extract Token should return null for malformed prefix", extractTokenFromHeader("Basic sample_token") === null);

  } catch (err) {
    console.error("Test execution caught an unexpected error:", err);
    failed++;
  }

  console.log("==================================================");
  console.log(`TEST RUN SUMMARY:`);
  console.log(`⭐ Total tests executed: ${passed + failed}`);
  console.log(`💚 Passed: ${passed}`);
  console.log(`💔 Failed: ${failed}`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runTests();
