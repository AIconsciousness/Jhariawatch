const express = require('express');

const router = express.Router();

/**
 * JhariaWatch news feed.
 *
 * The Google News RSS endpoint is a public, key-less feed, so the backend acts
 * as a small caching proxy: the app never talks to Google directly and every
 * device gets the same trimmed payload. A short in-memory cache keeps the free
 * Render instance from hammering the feed and makes offline retries cheap.
 */

const FEEDS = [
  {
    id: 'coalfield',
    query: 'Jharia coalfield OR Jharia fire OR Dhanbad coal',
    url: 'https://news.google.com/rss/search?q=Jharia+coalfield+OR+%22Jharia+fire%22+OR+%22Dhanbad%22+coal&hl=en-IN&gl=IN&ceid=IN:en'
  },
  {
    id: 'subsidence',
    query: 'land subsidence India OR coal mine subsidence OR satellite monitoring mine',
    url: 'https://news.google.com/rss/search?q=%22land+subsidence%22+OR+%22mine+subsidence%22+OR+%22coal+mine+fire%22+India&hl=en-IN&gl=IN&ceid=IN:en'
  }
];

const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = { items: [], fetchedAt: 0 };

const ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' '
};

function decodeEntities(value) {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (match) => ENTITIES[match] || match)
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? decodeEntities(match[1]) : '';
}

function categorize(text) {
  const value = text.toLowerCase();
  if (/(fire|blaze|burning|smoke)/.test(value)) return 'fire';
  if (/(subsidence|sinkhole|sinking|land|collapse|crack)/.test(value)) return 'subsidence';
  if (/(rehab|resettle|displace|housing|basti)/.test(value)) return 'rehabilitation';
  if (/(bharat coking|bccl|coal india|jharia master plan|government|court)/.test(value)) return 'policy';
  return 'coalfield';
}

function parseFeed(xml, feedId) {
  const items = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

  for (const block of blocks) {
    const title = pickTag(block, 'title');
    if (!title) continue;

    const rawLink = pickTag(block, 'link') || pickTag(block, 'guid');
    const publishedAt = pickTag(block, 'pubDate');
    const source = pickTag(block, 'source') || 'Google News';
    const snippet = pickTag(block, 'description');
    const parsedDate = publishedAt ? new Date(publishedAt) : null;

    items.push({
      id: `${feedId}-${Buffer.from(title).toString('base64').slice(0, 24)}`,
      title,
      snippet: snippet ? snippet.slice(0, 220) : '',
      url: rawLink,
      source,
      feed: feedId,
      category: categorize(`${title} ${snippet}`),
      publishedAt: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null
    });
  }

  return items;
}

async function fetchFeed(feed) {
  const response = await fetch(feed.url, {
    headers: {
      'User-Agent': 'JhariaWatch/1.2 (+https://jhariawatch.onrender.com)',
      Accept: 'application/rss+xml, application/xml, text/xml'
    }
  });

  if (!response.ok) throw new Error(`Feed ${feed.id} responded ${response.status}`);
  return parseFeed(await response.text(), feed.id);
}

/**
 * GET /api/news?limit=12
 * Returns the merged, de-duplicated, newest-first feed.
 */
router.get('/', async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 40);
  const fresh = Date.now() - cache.fetchedAt < CACHE_TTL_MS;

  if (fresh && cache.items.length) {
    return res.json({
      success: true,
      data: { items: cache.items.slice(0, limit), fetchedAt: new Date(cache.fetchedAt).toISOString(), cached: true }
    });
  }

  try {
    const results = await Promise.allSettled(FEEDS.map(fetchFeed));
    const merged = results
      .filter((result) => result.status === 'fulfilled')
      .flatMap((result) => result.value);

    const seen = new Set();
    const unique = merged
      .filter((item) => {
        const key = item.title.toLowerCase();
        if (!item.url || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => {
        const left = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const right = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        return right - left;
      });

    if (unique.length) {
      cache.items = unique;
      cache.fetchedAt = Date.now();
    }

    res.json({
      success: true,
      data: {
        items: (unique.length ? unique : cache.items).slice(0, limit),
        fetchedAt: new Date(cache.fetchedAt || Date.now()).toISOString(),
        cached: false
      }
    });
  } catch (error) {
    console.error('News feed error:', error.message);

    if (cache.items.length) {
      return res.json({
        success: true,
        data: { items: cache.items.slice(0, limit), fetchedAt: new Date(cache.fetchedAt).toISOString(), cached: true }
      });
    }

    res.status(503).json({
      success: false,
      error: {
        code: 'NEWS_UNAVAILABLE',
        message: { en: 'News feed is temporarily unavailable', hi: 'समाचार फ़ीड अभी उपलब्ध नहीं है' }
      }
    });
  }
});

module.exports = router;
