

export const env = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "https://staging.paybyapis.com",
  encryptMode: process.env.NEXT_PUBLIC_ENCRYPT || "apisi",
  // aesKey: process.env.NEXT_PUBLIC_AES_KEY,
  // aesIv: process.env.NEXT_PUBLIC_AES_IV,
};
