import { expect, it } from "vitest";
import workboxBuild from "../node_modules/workbox-build/package.json";

// Workaround: package.json overrides glob because workbox-build asks for ^11.0.1
// and every 11.x release has open advisories. Once workbox-build allows a fixed
// version, remove the override and this test. The steps are in
// https://github.com/martinfrancois/question-driven-talk-assistant/issues/1215
it("still needs the glob override", () => {
  expect(
    workboxBuild.dependencies.glob,
    "workbox-build asks for a different glob now. Check whether the override in package.json can go, see issue #1215.",
  ).toBe("^11.0.1");
});
