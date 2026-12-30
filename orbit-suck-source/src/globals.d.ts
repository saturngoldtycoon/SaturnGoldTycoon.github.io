// =====================================================================
// FILE-TYPE DECLARATIONS — teaching the code checker what the
// game's media files are
// =====================================================================
//
// When the game code says `import song from "./song.mp3"`, the type
// checker needs to know that what arrives is a web address (a
// string) pointing at the bundled file. Each block below says
// exactly that, one per file kind: styles, songs, videos, pictures.

declare module "*.css";
declare module "*.mp3" {
  const src: string;
  export default src;
}
declare module "*.mp4" {
  const src: string;
  export default src;
}
declare module "*.webm" {
  const src: string;
  export default src;
}
declare module "*.jpg" {
  const src: string;
  export default src;
}
declare module "*.png" {
  const src: string;
  export default src;
}
