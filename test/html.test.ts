import { expect, it } from "vite-plus/test";
import { html, raw } from "../src/html";

it("escapes interpolated text", () => {
  const title = `<script>alert("R&D's")</script>`;
  expect(html`<p title="${title}">${title}</p>`.value).toBe(
    '<p title="&lt;script&gt;alert(&quot;R&amp;D&#39;s&quot;)&lt;/script&gt;">&lt;script&gt;alert(&quot;R&amp;D&#39;s&quot;)&lt;/script&gt;</p>',
  );
});

it("keeps nested templates and trusted markup as they are", () => {
  const items = ["a", "b"].map((item) => html`<b>${item}</b>`);
  expect(html`<span>${items}</span>${raw("<hr />")}`.value).toBe(
    "<span><b>a</b><b>b</b></span><hr />",
  );
});

it("renders nothing for absent values, and keeps zero", () => {
  expect(html`<p>${false}${null}${undefined}${0}</p>`.value).toBe("<p>0</p>");
});
