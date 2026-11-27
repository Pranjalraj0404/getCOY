import { writeFile } from "node:fs/promises";
const sources = [
  "photo-1534528741775-53994a69daeb",
  "photo-1500648767791-00dcc994a43e",
  "photo-1524504388940-b1c1722653e1",
  "photo-1506794778202-cad84cf45f1d",
  "photo-1524250502761-1ac6f2e30d43",
  "photo-1519085360753-af0119f7cbe7",
];
await Promise.all(
  sources.map(async (id, i) => {
    const response = await fetch(
      "https://images.unsplash.com/" + id + "?w=900&q=85&fit=crop&crop=faces",
      { signal: AbortSignal.timeout(20000) },
    );
    if (!response.ok) throw new Error(id + ": " + response.status);
    await writeFile(
      "public/portraits/" + String(i + 1).padStart(2, "0") + ".jpg",
      Buffer.from(await response.arrayBuffer()),
    );
  }),
);
console.log("Six high-resolution demo portraits saved.");
