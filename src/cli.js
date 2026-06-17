#!/usr/bin/env node
"use strict";

var https = require("https");
var http = require("http");
var urlMod = require("url");

var MODEL = process.env.PAGEMIND_MODEL || "gpt-4o-mini";
var API_KEY = process.env.OPENAI_API_KEY;
var API_BASE = process.env.OPENAI_API_BASE || "https://api.openai.com/v1";

function fetchPage(urlStr) {
    return new Promise(function(resolve, reject) {
        var parsed = urlMod.parse(urlStr);
        var mod = parsed.protocol === "https:" ? https : http;
        var opts = { hostname: parsed.hostname, port: parsed.port, path: parsed.path, method: "GET",
            headers: { "User-Agent": "pagemind/0.1", "Accept": "text/html" }, timeout: 15000 };
        var req = mod.request(opts, function(res) {
            if (res.statusCode >= 400) return reject(new Error("HTTP " + res.statusCode));
            var chunks = [];
            res.on("data", function(c) { chunks.push(c); });
            res.on("end", function() {
                var html = Buffer.concat(chunks).toString("utf-8");
                var title = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [,""])[1];
                var desc = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || [,""])[1] ||
                           (html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i) || [,""])[1];
                var h1s = []; var h1Re = /<h1[^>]*>([^<]*)<\/h1>/gi; var m;
                while ((m = h1Re.exec(html)) !== null) h1s.push(m[1]);
                var text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
                               .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
                               .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
                var links = []; var lRe = /<a[^>]+href=["']([^"']+)["']/gi; var lm;
                while ((lm = lRe.exec(html)) !== null) links.push(lm[1]);
                resolve({ url: urlStr, title: title.trim(), description: desc.trim(),
                    headings: h1s.slice(0,5), textSample: text.slice(0,5000),
                    linkCount: links.length, wordCount: text.split(/\s+/).length,
                    hasViewport: /<meta[^>]+name=["']viewport["']/i.test(html),
                    hasLang: /<html[^>]+lang=["']/i.test(html) });
            });
        });
        req.on("error", reject);
        req.on("timeout", function() { req.destroy(); reject(new Error("Timeout")); });
        req.end();
    });
}

async function callLLM(prompt) {
    if (!API_KEY) throw new Error("OPENAI_API_KEY not set.");
    var resp = await fetch(API_BASE + "/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + API_KEY },
        body: JSON.stringify({ model: MODEL, messages: [
            { role: "system", content: "You are an expert web analyst. Analyze web pages and provide actionable insights." },
            { role: "user", content: prompt }
        ], max_tokens: 1000, temperature: 0.3 })
    });
    if (!resp.ok) throw new Error("API error " + resp.status + ": " + await resp.text());
    var data = await resp.json();
    return data.choices[0].message.content;
}

async function main() {
    var args = process.argv.slice(2);
    if (args.length === 0 || args[0] === "--help") {
        console.log("\npagemind -- AI Webpage Analyzer\n");
        console.log("Usage: pagemind <url> [--seo] [--content] [--tech]\n");
        console.log("  --seo       Focus on SEO analysis");
        console.log("  --content   Focus on content quality");
        console.log("  --tech      Focus on technical aspects");
        console.log("\nEnv: OPENAI_API_KEY (required), PAGEMIND_MODEL (default: gpt-4o-mini)\n");
        return;
    }

    var url = args[0];
    var focus = "general";
    if (args.indexOf("--seo") !== -1) focus = "seo";
    if (args.indexOf("--content") !== -1) focus = "content";
    if (args.indexOf("--tech") !== -1) focus = "tech";

    try {
        console.log("[pagemind] Fetching " + url + "...");
        var page = await fetchPage(url);

        console.log("[pagemind] Analyzing with " + MODEL + "...\n");

        var prompts = {
            seo: "Analyze this page for SEO:\n\nTitle: " + page.title + "\nDescription: " + page.description + "\nHeadings: " + page.headings.join(", ") + "\nLinks: " + page.linkCount + "\nWords: " + page.wordCount + "\n\nContent sample:\n" + page.textSample + "\n\nProvide: 1. Title quality 2. Meta description quality 3. Heading structure 4. Content length assessment 5. 2-3 specific improvements.",
            content: "Analyze content quality:\n\nTitle: " + page.title + "\nHeadings: " + page.headings.join(", ") + "\n\nContent:\n" + page.textSample + "\n\nProvide: 1. Content clarity 2. Structure/organization 3. Readability 4. Value to audience 5. 2-3 improvements.",
            tech: "Analyze technical aspects:\n\nURL: " + page.url + "\nHas viewport meta: " + page.hasViewport + "\nHas lang attribute: " + page.hasLang + "\n\nContent:\n" + page.textSample + "\n\nProvide: 1. Mobile-friendliness 2. Accessibility hints 3. Performance observations 4. 2-3 improvements.",
            general: "Analyze this webpage holistically:\n\nTitle: " + page.title + "\nDescription: " + page.description + "\nHeadings: " + page.headings.join(", ") + "\nLinks: " + page.linkCount + "\nWords: " + page.wordCount + "\nHas viewport: " + page.hasViewport + "\nHas lang: " + page.hasLang + "\n\nContent:\n" + page.textSample + "\n\nProvide: 1. Overall assessment 2. SEO basics 3. Content quality 4. Technical notes 5. Top 3 improvements."
        };

        var report = await callLLM(prompts[focus]);

        console.log("=".repeat(60));
        console.log("  PAGEMIND ANALYSIS: " + page.title || url);
        console.log("  Focus: " + focus);
        console.log("=".repeat(60));
        console.log("");
        console.log("Title:       " + (page.title || "(none)"));
        console.log("Description: " + (page.description || "(none)"));
        console.log("Word count:  " + page.wordCount);
        console.log("Links:       " + page.linkCount);
        console.log("");
        console.log(report);
        console.log("=".repeat(60));

    } catch (e) {
        console.error("[pagemind] Error: " + e.message);
    }
}

main();
