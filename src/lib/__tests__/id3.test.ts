import { describe, expect, it } from "vitest";
import { readMp3Tags, tagMp3Buffer } from "../id3";

// Minimal valid MPEG1 Layer3 frame header + padding so node-id3 treats it as an MP3 buffer
function createDummyMp3Buffer(): Buffer {
  const frame = Buffer.alloc(417, 0);
  frame[0] = 0xff;
  frame[1] = 0xfb;
  frame[2] = 0x90;
  frame[3] = 0x00;
  return frame;
}

describe("ID3 tagging", () => {
  it("writes all required ID3 tags including cover art and license URL", () => {
    const mp3 = createDummyMp3Buffer();
    // Minimal 1x1 PNG bytes for cover art test
    const fakeCover = Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
      "hex"
    );

    const tagged = tagMp3Buffer(mp3, {
      title: "Midnight Drive",
      artist: "Neon Echo",
      album: "City Lights",
      trackNumber: 3,
      year: "2024-05-12",
      genre: "Electronic",
      licenseUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
      coverBuffer: fakeCover,
      coverMime: "image/png",
    });

    const tags = readMp3Tags(tagged);
    expect(tags.title).toBe("Midnight Drive");
    expect(tags.artist).toBe("Neon Echo");
    expect(tags.album).toBe("City Lights");
    expect(tags.trackNumber).toBe("3");
    expect(tags.year).toBe("2024");
    expect(tags.genre).toBe("Electronic");
    expect(tags.copyright).toBe("https://creativecommons.org/licenses/by-nc/4.0/");
    expect(tags.copyrightUrl).toBe(
      "https://creativecommons.org/licenses/by-nc/4.0/"
    );
    expect(tags.userDefinedText).toEqual([
      {
        description: "LICENSE_URL",
        value: "https://creativecommons.org/licenses/by-nc/4.0/",
      },
    ]);
    expect(tags.image).toBeDefined();
    if (typeof tags.image === "object" && tags.image !== null) {
      expect(tags.image.mime).toBe("image/png");
      expect(tags.image.imageBuffer.equals(fakeCover)).toBe(true);
    }
  });

  it("handles missing metadata gracefully without throwing", () => {
    const mp3 = createDummyMp3Buffer();
    const tagged = tagMp3Buffer(mp3, {
      title: "Solo Piece",
      artist: "Acoustic One",
      album: "",
      trackNumber: null,
      year: null,
      genre: "",
      licenseUrl: "",
      coverBuffer: null,
    });

    const tags = readMp3Tags(tagged);
    expect(tags.title).toBe("Solo Piece");
    expect(tags.artist).toBe("Acoustic One");
    expect(tags.album).toBeUndefined();
    expect(tags.trackNumber).toBeUndefined();
    expect(tags.year).toBeUndefined();
    expect(tags.genre).toBeUndefined();
    expect(tags.image).toBeUndefined();
  });
});
