export const NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ?? "Test SDF Network ; September 2015";
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const AJO_ID =
  process.env.NEXT_PUBLIC_AJO_CONTRACT ?? "CDO2FOVNWPZ7ZMYRZBGOXVHMF4QPHO3X3RC2WGIZ2QR3O6XIUF75WOHM";
export const USDC_ID =
  process.env.NEXT_PUBLIC_USDC_CONTRACT ?? "CB5W6S2I4YIWA73DPXKJJY4JQ4XD5QM5OCGJW7V6XLPCRRLHKZD3IOFT";
export const EXPLORER = "https://stellar.expert/explorer/testnet";

/** Public URL of the deployed app (Open Graph images and links resolve against it). */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ajo-demo.vercel.app";
