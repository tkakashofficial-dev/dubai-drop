import { readFile, writeFile } from "node:fs/promises";

if (process.argv.includes("--publish")) {
  const review = JSON.parse(await readFile("candidates.json", "utf8"));
  const chosen = review.filter((c) => c.approved);
  if (
    !chosen.length ||
    chosen.length > 27 ||
    new Set(chosen.map((c) => c.id)).size !== chosen.length
  )
    throw Error("Approve up to 27 distinct videos, in venue manifest order");
  for (const c of chosen) {
    if (
      !c.hint?.trim() ||
      ![c.source, c.thumbnail].every(
        (v) => URL.canParse(v) && new URL(v).protocol === "https:",
      )
    )
      throw Error("Verified hint, original HTTPS link and thumbnail required");
  }
  await writeFile(
    "src/clips.json",
    JSON.stringify(
      chosen.map(({ approved, caption, platformId, ...clip }) => clip),
      null,
      2,
    ),
  );
} else {
  const key = process.env.ORIANE_API_KEY;
  if (!key) {
    console.error("Pending: set ORIANE_API_KEY in .env");
    process.exit(1);
  }
  const query = process.argv[2] || "Ain Dubai";
  const res = await fetch(
    "https://connect.oriane.xyz/rest/contents/search?limit=" +
      (process.argv[2] ? 6 : 1)+(process.argv.includes("--popular")?"&sort=viewsCount:desc":""),
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        operator: "and",
        filters: {
          format: { includes: ["video"] },
          platform: { includes: ["instagram"] },
          caption: { includesExactly: { values: [query] } },
        },
      }),
    },
  );
  if (!res.ok) throw Error(`Oriane search failed: HTTP ${res.status}`);
  const existing = await readFile("candidates.json", "utf8").then(
    JSON.parse,
    (e) => {
      if (e.code !== "ENOENT") throw e;
      return [];
    },
  );
  for (const c of (await res.json()).data.results) {
    if (existing.some((x) => x.id === c.id)) continue;
    existing.push({
      id: c.id,
      platformId: c.platformId,
      platform: c.platform,
      creator: c.profileHandle ?? c.profileDisplayName ?? undefined,
      thumbnail: c.thumbnailMediaUrl,
      views: c.viewsCount ?? undefined,
      date: c.publishedAt ?? undefined,
      duration: c.media?.[0]?.duration ?? undefined,
      caption: c.caption,
      source: "",
      hint: "",
      approved: false,
    });
  }
  await writeFile("candidates.json", JSON.stringify(existing, null, 2));
  console.log("Review candidates.json before publishing.");
}
