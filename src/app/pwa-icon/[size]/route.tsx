import { ImageResponse } from "next/og";
import { AppIconArtwork } from "@/components/AppIconArtwork";

export async function GET(
  _req: Request,
  context: { params: Promise<{ size: string }> },
) {
  const { size: rawSize } = await context.params;
  const parsed = rawSize === "512" ? 512 : 192;
  return new ImageResponse(<AppIconArtwork size={parsed} />, {
    width: parsed,
    height: parsed,
  });
}
