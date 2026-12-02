import type { APIRoute } from "astro";
import { isSupportedLanguage } from "../../i18n/translations";

/* The CV as a real PDF, printed by headless Chromium from the /[lang]/cv/
   page. Browsers that drop link annotations when printing (Safari on iPhone
   and iPad) download this instead, so every link in the CV stays clickable. */

/** Local Chrome for `astro dev` on macOS / Windows (@sparticuz/chromium is a
 *  Linux build for serverless). Override with CHROME_PATH. */
const LOCAL_CHROME: Partial<Record<NodeJS.Platform, string>> = {
  win32: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
};

async function launchBrowser() {
  // Loaded on demand: the rest of the site never pays for Chromium.
  const { default: puppeteer } = await import("puppeteer-core");
  if (process.platform === "linux" && !process.env.CHROME_PATH) {
    const { default: chromium } = await import("@sparticuz/chromium");
    return puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      executablePath: await chromium.executablePath(),
      headless: "shell",
    });
  }
  const executablePath = process.env.CHROME_PATH ?? LOCAL_CHROME[process.platform];
  if (!executablePath) throw new Error("CV PDF: set CHROME_PATH to a local Chrome binary");
  return puppeteer.launch({ executablePath, headless: true });
}

export const GET: APIRoute = async ({ params, request, redirect }) => {
  const lang = params.lang?.toLowerCase();
  if (!isSupportedLanguage(lang)) return redirect("/es/cv.pdf");

  const cvUrl = new URL(`/${lang}/cv/`, request.url);
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    // Preview deployments may sit behind Vercel Deployment Protection.
    const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    if (bypass) await page.setExtraHTTPHeaders({ "x-vercel-protection-bypass": bypass });
    // Desktop-sized viewport: the page lays the sheet out at its real A4 width.
    await page.setViewport({ width: 1280, height: 1800 });
    // "load" covers the photo and stylesheets; waiting for network idle only
    // adds time (and never settles if a preview toolbar keeps a connection).
    const response = await page.goto(cvUrl.href, { waitUntil: "load", timeout: 30_000 });
    if (!response?.ok()) throw new Error(`CV PDF: ${cvUrl.href} answered ${response?.status()}`);

    // Same path as the print button: wait for the fonts, then let the page
    // fit itself and pin its page breaks (its `beforeprint` handler).
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.dispatchEvent(new Event("beforeprint"));
    });

    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="CV_Ferran_Hernandez_${lang.toUpperCase()}.pdf"`,
        // Cached on Vercel's CDN until the next deployment (which purges it),
        // so Chromium only runs once in a while.
        "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    console.error(error);
    return new Response("The PDF could not be generated, please use the print button.", { status: 500 });
  } finally {
    await browser.close();
  }
};
