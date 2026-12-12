/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL backend thật (vd: https://artiz-be.fly.dev). Bỏ qua khi VITE_USE_MOCK=true. */
  readonly VITE_API_URL?: string;
  /** "true" = chạy bằng dữ liệu demo giả lập trong trình duyệt (src/lib/mockBackend.ts). */
  readonly VITE_USE_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
