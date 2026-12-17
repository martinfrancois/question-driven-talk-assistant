import { expect, test } from "@playwright/test";

test.describe("Service worker e2e tests", () => {
  // The build passes even when workbox-build finds no files to precache, and
  // the app then stops working offline.
  test("should precache the page with its script and stylesheet", async ({
    request,
  }) => {
    const serviceWorker = await (await request.get("/sw.js")).text();
    const page = await (await request.get("/index.html")).text();
    const assets = page.match(/assets\/[\w.-]+\.(?:js|css)/g) ?? [];

    expect(assets).toContainEqual(expect.stringMatching(/\.js$/));
    expect(assets).toContainEqual(expect.stringMatching(/\.css$/));
    for (const file of ["index.html", ...assets]) {
      expect(serviceWorker).toContain(`"${file}"`);
    }
  });
});
