/// <reference types="astro/client" />

interface Window {
  dataLayer: Array<Record<string, unknown> | IArguments>;
}

interface ImportMetaEnv {
  /** Base URL of the asset CDN (Cloudflare R2), e.g. https://assets.insurans.co. See src/lib/direktori/assets.ts. */
  readonly PUBLIC_ASSETS_CDN_URL?: string;
}
