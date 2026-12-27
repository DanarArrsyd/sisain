import "server-only";

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Environment variable ${name} belum diisi. Lihat .env.example.`);
  return value;
}

export function supabaseEnv() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    key: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  };
}

export function supabaseSecretKey() {
  return required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY);
}

export function googleClient() {
  return {
    id: required("GOOGLE_CLIENT_ID", process.env.GOOGLE_CLIENT_ID),
    secret: required("GOOGLE_CLIENT_SECRET", process.env.GOOGLE_CLIENT_SECRET),
  };
}

export function tokenEncryptionKey() {
  const key = Buffer.from(required("TOKEN_ENCRYPTION_KEY", process.env.TOKEN_ENCRYPTION_KEY), "base64");
  if (key.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY harus 32 byte dalam base64.");
  return key;
}
