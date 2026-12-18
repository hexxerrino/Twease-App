import * as Crypto from 'expo-crypto';

const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function bytesToBase64Url(bytes: Uint8Array): string {
  let result = '';
  let i = 0;

  for (; i + 3 <= bytes.length; i += 3) {
    const chunk = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    result += BASE64URL_ALPHABET[(chunk >> 18) & 0x3f];
    result += BASE64URL_ALPHABET[(chunk >> 12) & 0x3f];
    result += BASE64URL_ALPHABET[(chunk >> 6) & 0x3f];
    result += BASE64URL_ALPHABET[chunk & 0x3f];
  }

  const remaining = bytes.length - i;

  if (remaining === 1) {
    const chunk = bytes[i] << 16;
    result += BASE64URL_ALPHABET[(chunk >> 18) & 0x3f];
    result += BASE64URL_ALPHABET[(chunk >> 12) & 0x3f];
  } else if (remaining === 2) {
    const chunk = (bytes[i] << 16) | (bytes[i + 1] << 8);
    result += BASE64URL_ALPHABET[(chunk >> 18) & 0x3f];
    result += BASE64URL_ALPHABET[(chunk >> 12) & 0x3f];
    result += BASE64URL_ALPHABET[(chunk >> 6) & 0x3f];
  }

  return result;
}

function stringToAsciiBytes(str: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i);
  }

  return bytes;
}

export async function generatePkcePair() {
  const verifierBytes = await Crypto.getRandomBytesAsync(32);
  const verifier = bytesToBase64Url(verifierBytes);

  const verifierAsciiBytes = stringToAsciiBytes(verifier);
  const hashBuffer = await Crypto.digest(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifierAsciiBytes
  );
  const hashBytes = new Uint8Array(hashBuffer);
  const challenge = bytesToBase64Url(hashBytes);

  return { verifier, challenge };
}