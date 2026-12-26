import { expect, it } from "vitest";
import { videoSource, placement, pickerPath } from "../services/videoSource";
import { videoLinks } from "../components/admin/videoLinks";

const base = "https://beranked.domcraft.digital" + pickerPath;
const params =
  "?utm_source=substack&utm_medium=social&utm_campaign=br-bakery-202612";
const sample = base + params + "&utm_content=en";

it("resolves every bakery publication and keeps shared links distinct", () => {
  expect(Object.keys(videoLinks)).toHaveLength(13);
  for (const key of Object.keys(videoLinks)) {
    const { site, item } = placement(key)!;
    const url = new URL(base + params.replace("substack", site));
    if (item !== "bakery26")
      url.searchParams.append("utm_content", item.slice(-2));
    expect(videoSource(url, "")).toBe(key);
  }
  expect(
    videoSource(
      new URL(
        base +
          "?utm_source=youtube&utm_medium=social&utm_campaign=br-portfolio-01",
      ),
      "",
    ),
  ).toBe("video/youtube/profile");
  expect(
    videoSource(new URL(sample + "&extra=private#private"), "https://t.co/"),
  ).toBe("video/substack/bakery26-en");
  expect(videoSource(new URL(base), "https://www.tumblr.com/private")).toBe(
    "video/tumblr/ref",
  );
  expect(
    videoSource(new URL(base), "https://substack.com.example.com"),
  ).toBeUndefined();
});
it.each([
  sample + "&utm_source=x",
  sample + "&utm_content=ru",
  sample + "&UTM_CONTENT=en",
  sample + "&utm_term=private",
  sample + "&beranked_qa=1",
  sample.replace("social", "ads"),
  sample.replace("substack", "not-listed"),
  sample.replace("substack", "__proto__"),
  sample.replace("=en", "=private"),
  sample.replace(pickerPath, "/help"),
  sample.replace("br-bakery-202612", "br-other"),
])("does not misattribute %s", (input) => {
  expect(videoSource(new URL(input), "https://substack.com/")).toBeUndefined();
});
