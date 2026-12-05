declare module '*/zenn-syntax.mjs' {
  export function preprocessZennSyntax(source: string): string;
}
declare module '*/embeds.mjs' {
  export function youtubeId(url: string): string | null;
  export function tweetUrl(url: string): string | null;
}
declare module '*/link-card-data.mjs' {
  export interface LinkMetadata {
    title: string;
    description: string;
    image: string;
  }
  export function parseLinkMetadata(html: string, url: string): LinkMetadata;
}
