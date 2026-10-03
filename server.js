import http from "node:http";
import puppeteer from "puppeteer";

const port = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  if (req.url === "/api/browser-test") {
    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
      });

      const page = await browser.newPage();
      await page.goto("https://example.com", {
        waitUntil: "networkidle2"
      });

      const title = await page.title();
      await browser.close();

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, title }));
    } catch (error) {
      console.error(error);
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        success: false,
        error: error.message
      }));
    }

    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Node.js server is running");
});

server.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
