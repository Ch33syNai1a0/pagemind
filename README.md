# pagemind

> AI webpage analyzer — analyze any URL for SEO, content quality, and technical insights.

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-16+-green.svg)](https://nodejs.org/)

---

## What is pagemind?

Give **pagemind** a URL and it fetches the page, extracts metadata (title, description,
headings, word count, links, mobile/accessibility markers), and sends a structured prompt
to an LLM for analysis. Four focus modes: general, SEO, content, or technical.

```
$ pagemind https://example.com --seo

[pagemind] Fetching https://example.com...
[pagemind] Analyzing with gpt-4o-mini...

============================================================
  PAGEMIND ANALYSIS: Example Domain
  Focus: seo
============================================================

Title:       Example Domain
Description: (none)
Word count:  42
Links:       1

1. Title Quality
   The title "Example Domain" is too generic...

2. Meta Description
   Missing — add a compelling 150-char description...

3. Heading Structure
   Single H1 present. Consider adding H2s for sub-topics...
============================================================
```

## Quick Start

```bash
npm install -g .
setx OPENAI_API_KEY "sk-your-key-here"
pagemind https://github.com
```

## Features

- **Four Focus Modes** — general, `--seo`, `--content`, `--tech`
- **Smart Extraction** — title, meta description, headings, word count, link count
- **Accessibility Checks** — viewport meta, lang attribute detection
- **Structured Reports** — consistent analysis with actionable recommendations
- **Zero Dependencies** — Node.js built-in http/https + fetch for API

## Installation

```bash
git clone https://github.com/Ch33syNai1a0/pagemind.git
cd pagemind; npm install -g .
```

## Usage

```bash
pagemind https://example.com           # General analysis
pagemind https://example.com --seo     # SEO focus
pagemind https://example.com --content # Content quality
pagemind https://example.com --tech    # Technical audit
```

## Configuration

| Variable | Description | Default |
|---|---|---|
| `OPENAI_API_KEY` | OpenAI API key | Required |
| `PAGEMIND_MODEL` | Analysis model | `gpt-4o-mini` |

## License

MIT.
