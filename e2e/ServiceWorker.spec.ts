import { expect, test } from "@playwright/test";

test.describe("Service worker e2e tests", () => {
  // The build passes even when workbox-build finds no files to precache, and
  // the app then stops working offline.
  test("should precache the page with its scripts and stylesheet", async ({
    request,
  }) => {
    const serviceWorker = await (await request.get("/sw.js")).text();
    const page = await (await request.get("/index.html")).text();
    const assets: string[] = page.match(/assets\/[\w.-]+\.(?:js|css)/g) ?? [];
    const mainScript = assets.find((file) => file.endsWith(".js"));
    const main = await (await request.get(`/${mainScript}`)).text();
    // The dialogs and other parts that load after the first render.
    const laterScripts = main.match(/assets\/[\w.-]+\.js/g) ?? [];

    expect(laterScripts).toContainEqual(expect.stringMatching(/HelpModal/));
    expect(assets).toContainEqual(expect.stringMatching(/\.js$/));
    expect(assets).toContainEqual(expect.stringMatching(/\.css$/));
    for (const file of ["index.html", ...assets, ...laterScripts]) {
      expect(serviceWorker).toContain(`"${file}"`);
    }
  });
});
