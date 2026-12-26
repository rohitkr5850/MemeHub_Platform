import express from "express";

const router = express.Router();
import axios from "axios";
import auth from '../../middleware/auth.js';

const TEMPLATE_CACHE_TTL = 15 * 60 * 1000;
let templateCache = null;
let templateCacheExpiresAt = 0;

function isImgflipImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'i.imgflip.com';
  } catch {
    return false;
  }
}

router.get("/proxy-image", async (req, res) => {
  try {
    const url = String(req.query.url || '');
    if (!url) return res.status(400).send("URL missing");
    if (!isImgflipImageUrl(url)) return res.status(400).send("Unsupported image host");

    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 12000,
      maxContentLength: 15 * 1024 * 1024,
      maxRedirects: 0,
    });
    const contentType = response.headers['content-type'] || '';
    if (!contentType.startsWith('image/')) return res.status(415).send('URL did not return an image');

    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(response.data);
  } catch (err) {
    res.status(502).send("Failed to load image");
  }
});

router.get('/meme-templates', auth, async (req, res) => {
  try {
    if (templateCache && Date.now() < templateCacheExpiresAt) {
      return res.json({ templates: templateCache });
    }

    const response = await axios.get('https://api.imgflip.com/get_memes', {
      params: { type: 'image' },
      timeout: 12000,
      maxContentLength: 5 * 1024 * 1024,
    });
    const memes = response.data?.success ? response.data?.data?.memes : null;
    if (!Array.isArray(memes)) throw new Error('Template catalog response was invalid');

    templateCache = memes
      .filter((meme) => meme?.id && meme?.name && isImgflipImageUrl(meme?.url))
      .slice(0, 100)
      .map(({ id, name, url, width, height }) => ({
        id: String(id),
        name: String(name),
        url,
        width: Number(width) || null,
        height: Number(height) || null,
      }));
    templateCacheExpiresAt = Date.now() + TEMPLATE_CACHE_TTL;
    return res.json({ templates: templateCache });
  } catch (error) {
    console.error('Error fetching meme templates:', error.message);
    if (templateCache?.length) return res.json({ templates: templateCache, stale: true });
    return res.status(502).json({ message: 'Meme templates are temporarily unavailable' });
  }
});

// Manual-Caption
router.post("/generate-caption", (req, res) => {
  try {
    const captions = [
      "When you try to act normal but your brain says 'error 404'.",
      "Me: I will sleep early today. Also me at 3AM: one more meme.",
      "When you open the fridge for the 10th time hoping new food appears.",
      "My last 2 brain cells trying to work on Monday morning.",
      "When you accidentally open front camera and instantly regret life.",
      "That moment you realize the 'group study' is just chitchat.",
      "Me pretending to understand what’s happening in class.",
      "When you charge your phone for 5 minutes and expect 100%.",
      "When your mom says 'we need to talk'.",
      "When you're hungry but too lazy to cook.",
      "Me after doing 1 productive thing: I deserve a vacation.",
      "When WiFi stops working and your whole life falls apart.",
      "When you tell a joke and even you regret it instantly.",
      "Trying to act cool when the teacher calls your name.",
      "When you clean your room and can't find anything anymore.",
      "Me watching my clothes wash like it's a Netflix show.",
      "When autocorrect makes you look stupid.",
      "When your crush says 'bro'.",
      "That awkward moment when someone waves… but not at you.",
      "When you click 'add to cart' knowing damn well you won't buy it."
    ];

    // pick 3 random captions
    const random = captions
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    res.json({ captions: random });
  } catch (err) {
    res.status(500).json({ message: "Something went wrong." });
  }
});


// Tag Generate
router.post("/generate-tags", (req, res) => {
  try {
    const tags = ["funny", "relatable", "lol", "meme", "daily"];

    res.json({ tags });
  } catch (err) {
    res.status(500).json({ message: "Error generating tags" });
  }
});

export default router;
