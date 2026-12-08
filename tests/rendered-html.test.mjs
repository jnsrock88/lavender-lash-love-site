import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${pathname}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Lavender Lash Love homepage", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Lavender Lash Love \| Luxury Lash Artistry by Jen Shedrock<\/title>/i);
  assert.match(html, /Enhance your natural beauty with luxurious lashes &amp; brows/i);
  assert.match(html, /Custom lashes/);
  assert.match(html, /designed for you\./);
  assert.match(html, /home-hero-lash-care-products\.jpg/);
  assert.match(html, /Lavender Lash Love lash shampoo, care card, and lash wand/);
  assert.match(html, /jen-meet-portrait\.jpg/);
  assert.doesNotMatch(html, /home-hero-lash-application\.jpg/);
  assert.match(html, /Book your appointment/i);
  assert.doesNotMatch(html, /Custom lash artistry/);
  assert.doesNotMatch(html, /Softness, shape, and light\./);
  assert.equal((html.match(/<figure/g) ?? []).length, 0);
  assert.doesNotMatch(html, /Selected work|View full gallery/i);
  assert.ok(html.indexOf('id="locations"') < html.indexOf('id="services"'));
  assert.match(html, /Questions\? Everything you need to know is right here\./);
  assert.match(html, /href="\/faq"[^>]*>Explore FAQs/i);
  assert.doesNotMatch(html, /How do I know which lash style is right for me\?/);
  assert.match(html, /Korean Lash\/Brow Lift/);
  assert.match(html, /href="\/services#lifts-brows"/);
  assert.doesNotMatch(html, /<h3>Additional Services<\/h3>/);
  assert.match(html, />Testimonials<\/p>/);
  assert.match(html, /Angel<\/cite>/);
  assert.match(html, /Nicole<\/cite>/);
  assert.match(html, /Nyrie<\/cite>/);
  assert.equal((html.match(/<blockquote/g) ?? []).length, 3);
  assert.match(html, /href="https:\/\/share\.google\/IFUjR88NFvJjw7CkR"/);
  assert.match(html, />Read Our Google Reviews<\/a>/);
  assert.doesNotMatch(html, /Kind words|Placeholder testimonials|Client name placeholder/i);
  assert.match(html, /licensed cosmetologist since 2008 and lash artist since 2012/i);
  assert.match(html, /reaction when they open their eyes to their new lashes/i);
  assert.match(html.replaceAll("<!-- -->", ""), /© 2012 Lavender Lash Love/);
  assert.doesNotMatch(html, /Copyright year placeholder/i);
  assert.match(html, /\/brand\/logo-primary-transparent-2026\.png/);
  assert.match(html, /\/brand\/social-sharing-2026\.jpg/);
  assert.match(html, /property="og:image" content="https:\/\/lavlashluv\.com\/brand\/social-sharing-2026\.jpg"/i);
  assert.match(html, /name="twitter:card" content="summary_large_image"/i);
  assert.match(html, /application\/ld\+json/i);
  assert.match(html, /"@type":"BeautySalon"/i);
  assert.match(html, /11326 Ventura Blvd/i);
  assert.match(html, /1421 E Thousand Oaks Blvd/i);
  assert.match(html, /<link[^>]+rel="stylesheet"[^>]+\/assets\/index-[^"]+\.css/i);
  assert.doesNotMatch(html, /Your site is taking shape|codex-preview/i);
});

test("serves crawlable robots and sitemap metadata routes", async () => {
  const [robotsResponse, sitemapResponse] = await Promise.all([
    render("/robots.txt"),
    render("/sitemap.xml"),
  ]);

  assert.equal(robotsResponse.status, 200);
  const robots = await robotsResponse.text();
  assert.match(robots, /User-Agent: \*/i);
  assert.match(robots, /Allow: \/$/im);
  assert.match(robots, /Sitemap: https:\/\/lavlashluv\.com\/sitemap\.xml/i);

  assert.equal(sitemapResponse.status, 200);
  const sitemap = await sitemapResponse.text();
  for (const pathname of [
    "",
    "/services",
    "/gallery",
    "/about",
    "/locations",
    "/faq",
    "/contact",
    "/policies",
  ]) {
    assert.match(sitemap, new RegExp(`<loc>https://lavlashluv\\.com${pathname}</loc>`));
  }
});

test("server-renders every approved primary route", async () => {
  const routes = [
    ["/services", /Find the service that feels like you\./],
    ["/gallery", /Portraits in softness, shape, and light\./],
    ["/about", /Artistry, precision, and personal care\./],
    ["/locations", /Your appointment, a little closer to home\./],
    ["/faq", /A little clarity, before you arrive\./],
    ["/contact", /A thoughtful answer is never far away\./],
    ["/policies", /Complete Salon Policies &amp; Client Guidelines/],
  ];

  for (const [pathname, expected] of routes) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    assert.match(await response.text(), expected, pathname);
  }
});

test("uses the approved client portrait for the Services hero", async () => {
  const response = await render("/services");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /services-hero-client-lash-portrait\.jpg/);
  assert.match(html, /Client portrait showcasing a finished custom eyelash extension set/);
  assert.match(html, /object-fit:contain/);
  assert.doesNotMatch(html, /temporary-current-site\/gallery-04\.jpg/);
});

test("uses the approved full set, classic, and volume lash results on Home and Services", async () => {
  const [homeResponse, servicesResponse] = await Promise.all([
    render("/"),
    render("/services"),
  ]);
  assert.equal(homeResponse.status, 200);
  assert.equal(servicesResponse.status, 200);

  const [homeHtml, servicesHtml] = await Promise.all([
    homeResponse.text(),
    servicesResponse.text(),
  ]);
  assert.match(servicesHtml, /full-set-lashes-result\.jpg/);
  assert.doesNotMatch(servicesHtml, /temporary-current-site\/service-hybrid\.png/);
  for (const html of [homeHtml, servicesHtml]) {
    assert.match(html, /classic-lashes-result\.jpg/);
    assert.match(html, /volume-lashes-result\.jpg/);
    assert.doesNotMatch(html, /temporary-current-site\/service-classic\.jpg/);
    assert.doesNotMatch(html, /temporary-current-site\/service-volume\.jpg/);
  }
});

test("renders the approved 27-image client gallery without temporary portfolio imagery", async () => {
  const response = await render("/gallery");
  assert.equal(response.status, 200);

  const html = await response.text();
  for (let index = 1; index <= 27; index += 1) {
    assert.match(html, new RegExp(`gallery-client-portrait-${String(index).padStart(2, "0")}\\.jpg`));
  }
  assert.equal((html.match(/gallery-client-portrait-\d{2}\.jpg/g) ?? []).length, 27);
  assert.doesNotMatch(html, /Temporary portfolio imagery|temporary selections/i);
  assert.doesNotMatch(html, /temporary-current-site\/gallery-|beauty-portrait-0[12]\.jpeg/);
});

test("renders the four approved About Jen chapters with Jen's portrait and photo spaces", async () => {
  const response = await render("/about");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Artistry, precision, and personal care\./);
  assert.match(html, /Meet Jen/);
  assert.match(html, /The Art Behind the Lashes/);
  assert.match(html, /More Than an Appointment/);
  assert.match(html, /Your Lash Experience Starts Here/);
  assert.match(html, /licensed cosmetologist in 2008/);
  assert.match(html, /opportunity to learn eyelash extensions came along in 2012/);
  assert.match(html, /over 14 years of lash experience/);
  assert.equal((html.match(/class="about-chapter-media" role="img"/g) ?? []).length, 0);
  assert.match(html, /jen-meet-portrait\.jpg/);
  assert.match(html, /Portrait of Jen Shedrock, artist behind Lavender Lash Love/);
  assert.match(html, /jen-lash-application\.jpg/);
  assert.match(html, /Jen applying eyelash extensions to a client/);
  assert.match(html, /jen-aftercare-studio\.jpg/);
  assert.match(html, /Lavender Lash Love aftercare products in the studio/);
  assert.match(html, /finished-lash-result\.jpg/);
  assert.match(html, /Finished custom eyelash extension result/);
  assert.match(html, /Book Your Appointment/);
  assert.doesNotMatch(html.replaceAll("<!-- -->", ""), /Book Your Appointment 💜/);
  assert.doesNotMatch(html, /I want every client to feel seen before a single lash is placed/);
  assert.doesNotMatch(html, /Enhance the expression\. Never overwhelm the person\./);
  assert.doesNotMatch(html, /Why clients return/);
});

test("renders the approved appointment FAQ guidance and complete service guide", async () => {
  const response = await render("/faq");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /faq-hero-lash-application\.jpg/);
  assert.match(html, /Jen applying eyelash extensions to a client/);
  assert.doesNotMatch(html, /temporary-current-site\/gallery-03\.png/);
  assert.match(html, /Please arrive with clean lashes and no mascara/i);
  assert.match(html, /Please use the restroom before your service/i);
  assert.match(html, /personalized consultation before the service begins/i);
  assert.match(html, /how your natural lashes grow/i);
  assert.match(html, /what happens during the appointment/i);
  assert.match(html, /how to care for your lashes afterward/i);
  assert.match(html, /remove contact lenses before your lash service/i);
  assert.match(html, /A contact case can be provided if needed/i);
  assert.match(html, /Full Set/);
  assert.match(html, /3–5 Week Fill/);
  assert.match(html, /Fill From Another Lash Artist/);
  assert.match(html, /Korean Lash Lift &amp; Tint/);
  assert.doesNotMatch(html, /Approved preparation instructions will be added here/i);
  assert.doesNotMatch(html, /Approved contact-lens guidance will be added before launch/i);
});

test("renders approved appointment timing, experience, retention, and aftercare guidance", async () => {
  const response = await render("/faq");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /cozy heated lash bed, soft blankets, and calming music/i);
  assert.match(html, /How long will my appointment take\?/i);
  assert.match(html, /2–3 hours/i);
  assert.match(html, /Lash fill appointments typically take/i);
  assert.match(html, /How do I care for my lash extensions\?/i);
  assert.match(html, /Can I wear mascara with lash extensions\?/i);
  assert.match(html, /Can I swim with lash extensions\?/i);
  assert.match(html, /Can I get my lash extensions wet\?/i);
  assert.match(html, /What can affect lash retention\?/i);
  assert.match(html, /partnership between you and your lash artist/i);
  assert.doesNotMatch(html, /How long will I be there\?/i);
  assert.doesNotMatch(html, /Placeholder: Approved cleansing, brushing, and product guidance/i);
  assert.doesNotMatch(html, /Placeholder: Jen’s approved post-appointment timing/i);
});

test("renders approved fill maintenance and sensitivity guidance", async () => {
  const response = await render("/faq");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Most clients schedule their fills every/i);
  assert.match(html, /40% of your lash extensions remaining/i);
  assert.match(html, /Can Jen fill lashes applied by another artist\?/i);
  assert.match(html, /case-by-case basis/i);
  assert.match(html, /Sensitivities &amp; Safety/i);
  assert.match(html, /Are lash extensions safe\?/i);
  assert.match(html, /What if I have sensitive eyes or allergies\?/i);
  assert.match(html, /What is a reaction or contact dermatitis\?/i);
  assert.match(html, /a patch test cannot guarantee that a reaction will not occur/i);
  assert.match(html, /contact a healthcare professional for proper evaluation and treatment/i);
  assert.match(html, /Can I book with an eye condition or illness\?/i);
  assert.doesNotMatch(html, /Approved maintenance intervals and eligibility requirements/i);
  assert.doesNotMatch(html, /Approved sensitivity, consultation, and patch-test guidance/i);
  assert.doesNotMatch(html, /Approved safety guidance and referral language/i);
});

test("renders the approved booking policies without placeholders", async () => {
  const response = await render("/policies");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Complete Salon Policies &amp; Client Guidelines/i);
  assert.match(html, /Cancellation &amp; Rescheduling Policy/i);
  assert.match(html, /A \$50 deposit is required to book/i);
  assert.match(html, /50% of the scheduled service/i);
  assert.match(html, /100% of the scheduled service/i);
  assert.match(html, /A \$75 special appointment fee/i);
  assert.match(html, /Trained service animals are permitted/i);
  assert.match(html, /All services provided by Lavender Lash Love are non-refundable/i);
  assert.match(html, /Photography &amp; Video Release Policy/i);
  assert.match(html, /Client Consent, Risks &amp; Liability Release/i);
  assert.match(html, /Quick Reference: Your Main Fees &amp; Rules/i);
  assert.match(html, /Marketing photography/i);
  assert.doesNotMatch(html, /Placeholder policy/i);
  assert.doesNotMatch(html, /Prototype notice/i);
});

test("keeps the Policies layout constrained on mobile screens", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.policy-list > section \{[\s\S]*?grid-template-columns: 3rem minmax\(0, 1fr\)/);
  assert.match(css, /\.policy-table-wrap table \{[\s\S]*?min-width: 0;[\s\S]*?table-layout: fixed/);
  assert.match(css, /\.policy-list h2 \{[\s\S]*?overflow-wrap: anywhere/);
});

test("keeps regular text and navigation at accessible minimum sizes", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /font-size:\s*max\(1rem, 1em\)\s*!important/);
  assert.match(css, /\.desktop-nav a,[\s\S]*font-size:\s*0\.875rem\s*!important/);
  assert.match(css, /\.mobile-booking[\s\S]*font-size:\s*0\.875rem\s*!important/);
});

test("keeps business links and media centralized", async () => {
  const [content, media, home, services, contact, locations, chrome] = await Promise.all([
    readFile(new URL("../app/content.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/media.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/HomePage.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/services/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/contact/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/locations/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/SiteChrome.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(content, /https:\/\/lavlashluv\.glossgenius\.com\/\?location_token=1003d-e180752e-e5f7-4415-ad1c-55891524f2c4/);
  assert.match(media, /logo:\s*"\/brand\/logo-primary-transparent-2026\.png"/);
  assert.match(media, /keratin:\s*"\/images\/approved\/korean-lash-lift-tint\.jpg"/);
  assert.match(home, /BOOKING_CHOOSER_URL/);
  assert.match(home, /business\.locations/);
  assert.match(services, /business\.serviceMenu/);
  assert.doesNotMatch([content, home, services, contact, locations, chrome].join("\n"), /vagaro/i);
});

test("routes every booking action to GlossGenius", async () => {
  const bookingUrl = "https://lavlashluv.glossgenius.com/?location_token=1003d-e180752e-e5f7-4415-ad1c-55891524f2c4";

  for (const pathname of ["/", "/services", "/locations", "/contact", "/faq", "/policies"]) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.match(html, new RegExp(bookingUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), pathname);
    assert.doesNotMatch(html, /vagaro/i, pathname);
    assert.match(html, /By booking, you agree to our/i, pathname);
    assert.match(html, /href="\/policies"[^>]*>Booking Policies<\/a>/i, pathname);

    const bookingAnchors = html.match(/<a\b[^>]*href="https:\/\/lavlashluv\.glossgenius\.com\/\?location_token=1003d-e180752e-e5f7-4415-ad1c-55891524f2c4"[^>]*>/g) ?? [];
    assert.ok(bookingAnchors.length > 0, `${pathname} should include a booking link`);
    for (const anchor of bookingAnchors) {
      assert.match(anchor, /target="_blank"/, `${pathname} booking links should open in a new window`);
      assert.match(anchor, /rel="noopener noreferrer"|rel="noreferrer"/, `${pathname} booking links should be safe`);
    }
  }
});

test("renders the updated Studio City address everywhere", async () => {
  for (const pathname of ["/", "/locations", "/contact"]) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.match(html, /11326 Ventura Blvd/i, pathname);
    if (pathname === "/locations") {
      assert.match(html, /11326%20Ventura%20Blvd/i, pathname);
    }
    assert.match(html, /Studio City, CA 91604/i, pathname);
    assert.doesNotMatch(html, /4054|Laurel Canyon|Venture/i, pathname);
  }
});

test("renders the updated Studio City schedule", async () => {
  const response = await render("/locations");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Tuesday: 10:00 AM–6:00 PM/);
  assert.match(html, /Wednesday: 10:00 AM–6:00 PM/);
  assert.match(html, /Thursday: 12:00 PM–6:00 PM/);
  assert.match(html, /Friday: 10:00 AM–6:00 PM/);
  assert.doesNotMatch(html, /Tuesday: 11:00 AM–8:00 PM|Thursday: Closed|Friday: 10:00 AM–8:00 PM/);
});

test("uses the approved location exterior photos on Home and Locations", async () => {
  const [locationsResponse, homeResponse] = await Promise.all([
    render("/locations"),
    render("/"),
  ]);
  assert.equal(locationsResponse.status, 200);
  assert.equal(homeResponse.status, 200);

  const [locationsHtml, homeHtml] = await Promise.all([
    locationsResponse.text(),
    homeResponse.text(),
  ]);
  assert.match(locationsHtml, /\/images\/approved\/studio-city-d-miller-exterior\.jpg/);
  assert.match(locationsHtml, /Exterior of D\. Miller Hair Lounge in Studio City/);
  assert.match(locationsHtml, /\/images\/approved\/thousand-oaks-goddess-exterior\.jpg/);
  assert.match(locationsHtml, /Exterior of Goddess Beauty Salon in Thousand Oaks/);
  assert.match(homeHtml, /studio-city-d-miller-exterior\.jpg/);
  assert.match(homeHtml, /Exterior of D\. Miller Hair Lounge in Studio City/);
  assert.match(homeHtml, /thousand-oaks-goddess-exterior\.jpg/);
  assert.match(homeHtml, /Exterior of Goddess Beauty Salon in Thousand Oaks/);
  assert.doesNotMatch(homeHtml, /home-location-studio-city\.jpg/);
  assert.doesNotMatch(homeHtml, /home-location-thousand-oaks\.jpg/);
});

test("uses the approved treatment room photo for the Locations hero only", async () => {
  const [locationsResponse, aboutResponse] = await Promise.all([
    render("/locations"),
    render("/about"),
  ]);
  assert.equal(locationsResponse.status, 200);
  assert.equal(aboutResponse.status, 200);

  const [locationsHtml, aboutHtml] = await Promise.all([
    locationsResponse.text(),
    aboutResponse.text(),
  ]);
  assert.match(locationsHtml, /locations-hero-studio-room\.jpg/);
  assert.match(locationsHtml, /Lavender Lash Love treatment room/);
  assert.doesNotMatch(aboutHtml, /locations-hero-studio-room\.jpg/);
});

test("renders the traditional lash and brow lift as a separate bookable service", async () => {
  const response = await render("/services");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Korean Lash\/Brow Lift/);
  assert.match(html, /Traditional Lash\/Brow Lift/);
  assert.match(html, /\$130 · 80 min/);
  assert.match(html, /A classic, efficient treatment for either lashes or brows/);
  assert.match(
    html,
    /BE AWARE YOU CANNOT GET YOUR LASHES WET FOR 24 HOURS POST SERVICE/,
  );
  assert.match(html, /aria-label="Book Traditional Lash\/Brow Lift"/);
});

test("does not render placeholder or prototype review copy on public pages", async () => {
  for (const pathname of ["/", "/about", "/faq", "/locations", "/policies", "/services"]) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.doesNotMatch(html, /Placeholder:|Placeholder biography|Personal note placeholder|Credential placeholder|Advanced training placeholder|copyright year placeholder/i, pathname);
    assert.doesNotMatch(html, /This prototype organizes the questions clients ask most/i, pathname);
    assert.doesNotMatch(html, /Final answers will be reviewed and approved by Jen/i, pathname);
    assert.doesNotMatch(html, /copyright year placeholder/i, pathname);
  }
});
