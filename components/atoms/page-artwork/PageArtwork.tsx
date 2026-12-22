import { PaperBackground } from "./PaperBackground";
import type { Artwork } from "./artwork";

export type { Artwork } from "./artwork";

export function PageArtwork(_: { artwork: Artwork }) {
  return <PaperBackground />;
}
