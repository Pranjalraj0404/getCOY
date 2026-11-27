import { mkdir, writeFile } from "node:fs/promises";
await mkdir("public/portraits", { recursive: true });
let next = 0;
async function worker() {
  while (next < 36) {
    const i = next++;
    const gender = i % 2 === 0 ? "women" : "men";
    const url =
      "https://randomuser.me/api/portraits/" + gender + "/" + (i + 21) + ".jpg";
    let success = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error("HTTP " + res.status);
        await writeFile(
          "public/portraits/" + String(i + 1).padStart(2, "0") + ".jpg",
          Buffer.from(await res.arrayBuffer()),
        );
        success = true;
        break;
      } catch (error) {
        if (attempt === 2) console.error(url, error.message);
      }
    }
    if (!success) process.exitCode = 1;
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log("Portrait download finished.");
