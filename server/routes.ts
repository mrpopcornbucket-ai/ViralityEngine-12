import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  insertProductSchema,
  insertCustomerSchema,
  insertCampaignSchema,
  insertJobSchema,
  insertAccountSchema,
  insertAssetSchema,
  insertPostSchema,
  insertSmartLinkSchema,
  insertLinkClickSchema,
} from "@shared/sqlite-schema";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import path from "path";
import fs from "fs";

// Set FFmpeg path
if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

// Auto-Ads Booster helper function
async function createAdCampaign(account: any, post: any, dailyBudget: number, userId: string) {
  try {
    if (account.platform === 'instagram' || account.platform === 'facebook') {
      // Meta Ads Integration (placeholder - requires Meta Marketing API)
      if (process.env.META_APP_ID && account.metaAdAccountId && account.accessToken) {
        console.log(`Creating Meta ad for post ${post.id} with budget $${dailyBudget}`);
        // Implementation would use Meta Marketing API to create campaign/adset/ad
        // const adCampaign = await createMetaAd(account, post, dailyBudget);
      }
    } else if (account.platform === 'tiktok') {
      // TikTok Ads Integration (placeholder - requires TikTok Marketing API)
      if (process.env.TIKTOK_APP_ID && account.tiktokAdvertiserId && account.accessToken) {
        console.log(`Creating TikTok ad for post ${post.id} with budget $${dailyBudget}`);
        // Implementation would use TikTok Marketing API
        // const adCampaign = await createTikTokAd(account, post, dailyBudget);
      }
    } else if (account.platform === 'youtube') {
      // YouTube/Google Ads Integration (placeholder - requires Google Ads API)
      if (process.env.GOOGLE_CLIENT_ID && account.googleAdsCustomerId && account.accessToken) {
        console.log(`Creating YouTube ad for post ${post.id} with budget $${dailyBudget}`);
        // Implementation would use Google Ads API
        // const adCampaign = await createYouTubeAd(account, post, dailyBudget);
      }
    }
  } catch (error) {
    console.error(`Failed to create ad campaign for ${account.platform}:`, error);
    throw error;
  }
}

// Configure multer for asset uploads (videos and images)
const multerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads/assets';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const assetType = file.mimetype.startsWith('video/') ? 'video' : 'image';
    cb(null, `${assetType}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: multerStorage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const videoTypes = /mp4|avi|mkv|mov|wmv|flv|webm/;
    const imageTypes = /jpeg|jpg|png|gif|webp/;
    const ext = path.extname(file.originalname).toLowerCase();
    
    const isVideo = videoTypes.test(ext) || file.mimetype.startsWith('video/');
    const isImage = imageTypes.test(ext) || file.mimetype.startsWith('image/');
    
    if (isVideo || isImage) {
      return cb(null, true);
    } else {
      cb(new Error('Only video and image files are allowed'));
    }
  }
});

// Background asset processing function
async function processAssetInBackground(assetId: string, filePath: string, assetType: 'video' | 'image', userId: string) {
  try {
    const thumbnailDir = './uploads/thumbnails';
    if (!fs.existsSync(thumbnailDir)) {
      fs.mkdirSync(thumbnailDir, { recursive: true });
    }
    
    const thumbnailPath = path.join(thumbnailDir, `thumb-${assetId}.jpg`);
    let duration: number | undefined;
    let resolution: string | undefined;
    
    if (assetType === 'video') {
      // Process video: generate thumbnail and get metadata
      await new Promise<void>((resolve, reject) => {
        ffmpeg(filePath)
          .screenshots({
            timestamps: ['00:00:01'],
            filename: `thumb-${assetId}.jpg`,
            folder: thumbnailDir,
            size: '320x240'
          })
          .on('end', () => resolve())
          .on('error', reject);
      });
      
      // Get video metadata
      await new Promise<void>((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
          if (err) {
            reject(err);
            return;
          }
          
          const videoStream = metadata.streams.find(s => s.codec_type === 'video');
          if (videoStream) {
            duration = metadata.format.duration;
            resolution = `${videoStream.width}x${videoStream.height}`;
          }
          resolve();
        });
      });
    } else {
      // Process image: create thumbnail using sharp
      const sharp = require('sharp');
      await sharp(filePath)
        .resize(320, 240, { fit: 'cover' })
        .jpeg({ quality: 80 })
        .toFile(thumbnailPath);
      
      // Get image metadata
      const metadata = await sharp(filePath).metadata();
      resolution = `${metadata.width}x${metadata.height}`;
    }
    
    // Update asset with processing results
    await storage.updateAsset(assetId, {
      status: 'ready',
      thumbnailPath,
      duration,
      resolution,
    }, userId);
    
    console.log(`Asset ${assetId} processed successfully`);
  } catch (error) {
    console.error(`Error processing asset ${assetId}:`, error);
    
    // Mark asset as failed
    await storage.updateAsset(assetId, {
      status: 'failed',
    }, userId);
  }
}

// Helper function for optimal posting times
function getOptimalPostTime(platform: string): Date {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Optimal posting times by platform (in hours)
  const optimalTimes = {
    instagram: [11, 13, 17], // 11am, 1pm, 5pm
    tiktok: [9, 12, 19], // 9am, 12pm, 7pm
    youtube: [14, 15, 20], // 2pm, 3pm, 8pm
    facebook: [9, 13, 15], // 9am, 1pm, 3pm
    twitter: [8, 12, 17], // 8am, 12pm, 5pm
    linkedin: [8, 10, 17], // 8am, 10am, 5pm
  };
  
  const times = optimalTimes[platform as keyof typeof optimalTimes] || optimalTimes.instagram;
  const randomTime = times[Math.floor(Math.random() * times.length)];
  
  // Schedule for next occurrence of the optimal time
  const scheduledTime = new Date(today);
  scheduledTime.setHours(randomTime, 0, 0, 0);
  
  // If the time has passed today, schedule for tomorrow
  if (scheduledTime.getTime() <= now.getTime()) {
    scheduledTime.setDate(scheduledTime.getDate() + 1);
  }
  
  return scheduledTime;
}

// Initialize Stripe only if API key is provided
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard analytics
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get('/api/dashboard/revenue', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const revenueData = await storage.getRevenueData(userId);
      res.json(revenueData);
    } catch (error) {
      console.error("Error fetching revenue data:", error);
      res.status(500).json({ message: "Failed to fetch revenue data" });
    }
  });

  app.get('/api/dashboard/product-performance', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const productPerformance = await storage.getProductPerformance(userId);
      res.json(productPerformance);
    } catch (error) {
      console.error("Error fetching product performance:", error);
      res.status(500).json({ message: "Failed to fetch product performance" });
    }
  });

  // Asset routes
  app.get('/api/assets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const assets = await storage.getAssets(userId);
      res.json(assets);
    } catch (error) {
      console.error("Error fetching assets:", error);
      res.status(500).json({ message: "Failed to fetch assets" });
    }
  });

  app.post('/api/assets/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { title, caption, ctaText, ctaUrl } = req.body;
      
      if (!title) {
        return res.status(400).json({ message: "Title is required" });
      }

      const assetType = file.mimetype.startsWith('video/') ? 'video' : 'image';
      const format = path.extname(file.originalname).toLowerCase().slice(1);

      // Create asset record
      const asset = await storage.createAsset({
        type: assetType,
        storagePath: file.path,
        title,
        caption,
        ctaText,
        ctaUrl,
        fileSize: file.size,
        format,
        status: 'processing',
        tags: [],
        userId,
      });

      // Process asset in background
      processAssetInBackground(asset.id, file.path, assetType, userId);

      res.json(asset);
    } catch (error) {
      console.error("Error uploading asset:", error);
      res.status(500).json({ message: "Failed to upload asset" });
    }
  });

  app.put('/api/assets/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const updateData = insertAssetSchema.partial().parse(req.body);
      
      const asset = await storage.updateAsset(id, updateData, userId);
      res.json(asset);
    } catch (error) {
      console.error("Error updating asset:", error);
      res.status(500).json({ message: "Failed to update asset" });
    }
  });

  app.delete('/api/assets/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      // Get asset to delete files
      const asset = await storage.getAsset(id, userId);
      if (asset) {
        // Delete files from filesystem
        if (fs.existsSync(asset.storagePath)) {
          fs.unlinkSync(asset.storagePath);
        }
        if (asset.thumbnailPath && fs.existsSync(asset.thumbnailPath)) {
          fs.unlinkSync(asset.thumbnailPath);
        }
      }
      
      await storage.deleteAsset(id, userId);
      res.json({ message: "Asset deleted successfully" });
    } catch (error) {
      console.error("Error deleting asset:", error);
      res.status(500).json({ message: "Failed to delete asset" });
    }
  });

  // Serve uploaded files
  app.get('/api/assets/:id/file', async (req, res) => {
    try {
      const { id } = req.params;
      const asset = await storage.getAsset(id, req.user?.claims?.sub);
      
      if (!asset || !fs.existsSync(asset.storagePath)) {
        return res.status(404).json({ message: "Asset not found" });
      }
      
      res.sendFile(path.resolve(asset.storagePath));
    } catch (error) {
      console.error("Error serving asset:", error);
      res.status(500).json({ message: "Failed to serve asset" });
    }
  });

  app.get('/api/assets/:id/thumbnail', async (req, res) => {
    try {
      const { id } = req.params;
      const asset = await storage.getAsset(id, req.user?.claims?.sub);
      
      if (!asset || !asset.thumbnailPath || !fs.existsSync(asset.thumbnailPath)) {
        return res.status(404).json({ message: "Thumbnail not found" });
      }
      
      res.sendFile(path.resolve(asset.thumbnailPath));
    } catch (error) {
      console.error("Error serving thumbnail:", error);
      res.status(500).json({ message: "Failed to serve thumbnail" });
    }
  });

  // Account routes (Social Media OAuth)
  app.get('/api/accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accounts = await storage.getAccounts(userId);
      res.json(accounts);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      res.status(500).json({ message: "Failed to fetch accounts" });
    }
  });

  app.post('/api/accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accountData = insertAccountSchema.parse(req.body);
      
      const account = await storage.createAccount({
        ...accountData,
        userId,
      });
      
      res.json(account);
    } catch (error) {
      console.error("Error creating account:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.put('/api/accounts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const updateData = insertAccountSchema.partial().parse(req.body);
      
      const account = await storage.updateAccount(id, updateData, userId);
      res.json(account);
    } catch (error) {
      console.error("Error updating account:", error);
      res.status(500).json({ message: "Failed to update account" });
    }
  });

  app.delete('/api/accounts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      await storage.deleteAccount(id, userId);
      res.json({ message: "Account deleted successfully" });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // OAuth handlers for different platforms
  app.get('/api/oauth/:platform/authorize', isAuthenticated, async (req: any, res) => {
    try {
      const { platform } = req.params;
      const userId = req.user.claims.sub;
      
      // Generate OAuth URLs based on platform
      let authUrl = '';
      
      switch (platform) {
        case 'instagram':
          // Instagram Graph API OAuth (requires Meta App)
          const instagramClientId = process.env.META_APP_ID;
          const redirectUri = `${process.env.BASE_URL}/api/oauth/instagram/callback`;
          authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
            `client_id=${instagramClientId}&` +
            `redirect_uri=${encodeURIComponent(redirectUri)}&` +
            `scope=instagram_basic,instagram_content_publish,pages_read_engagement&` +
            `response_type=code&` +
            `state=${userId}`;
          break;
          
        case 'tiktok':
          // TikTok Business API OAuth
          const tiktokClientKey = process.env.TIKTOK_APP_ID;
          const tiktokRedirectUri = `${process.env.BASE_URL}/api/oauth/tiktok/callback`;
          authUrl = `https://business-api.tiktok.com/portal/auth?` +
            `app_id=${tiktokClientKey}&` +
            `redirect_uri=${encodeURIComponent(tiktokRedirectUri)}&` +
            `state=${userId}`;
          break;
          
        case 'youtube':
          // Google/YouTube OAuth
          const googleClientId = process.env.GOOGLE_CLIENT_ID;
          const googleRedirectUri = `${process.env.BASE_URL}/api/oauth/youtube/callback`;
          authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${googleClientId}&` +
            `redirect_uri=${encodeURIComponent(googleRedirectUri)}&` +
            `scope=https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly&` +
            `response_type=code&` +
            `access_type=offline&` +
            `state=${userId}`;
          break;
          
        case 'reddit':
          // Reddit API OAuth
          const redditClientId = process.env.REDDIT_CLIENT_ID;
          const redditRedirectUri = `${process.env.BASE_URL}/api/oauth/reddit/callback`;
          authUrl = `https://www.reddit.com/api/v1/authorize?` +
            `client_id=${redditClientId}&` +
            `response_type=code&` +
            `state=${userId}&` +
            `redirect_uri=${encodeURIComponent(redditRedirectUri)}&` +
            `duration=permanent&` +
            `scope=submit,read`;
          break;
          
        default:
          return res.status(400).json({ message: "Unsupported platform" });
      }
      
      res.json({ authUrl });
    } catch (error) {
      console.error("Error generating auth URL:", error);
      res.status(500).json({ message: "Failed to generate auth URL" });
    }
  });

  // OAuth callback handlers
  app.get('/api/oauth/instagram/callback', async (req, res) => {
    try {
      const { code, state: userId } = req.query;
      
      if (!code || !userId) {
        return res.status(400).send('Invalid OAuth callback');
      }

      // Exchange code for access token
      const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.META_APP_ID!,
          client_secret: process.env.META_APP_SECRET!,
          redirect_uri: `${process.env.BASE_URL}/api/oauth/instagram/callback`,
          code: code as string,
        }),
      });

      const tokenData = await tokenResponse.json();
      
      if (tokenData.access_token) {
        // Get Instagram Business Account info
        const pageResponse = await fetch(
          `https://graph.facebook.com/v18.0/me/accounts?access_token=${tokenData.access_token}`
        );
        const pageData = await pageResponse.json();
        
        if (pageData.data && pageData.data.length > 0) {
          const page = pageData.data[0];
          
          // Get Instagram Business Account
          const igResponse = await fetch(
            `https://graph.facebook.com/v18.0/${page.id}?fields=instagram_business_account&access_token=${tokenData.access_token}`
          );
          const igData = await igResponse.json();
          
          if (igData.instagram_business_account) {
            // Store account
            await storage.createAccount({
              platform: 'instagram',
              accountId: igData.instagram_business_account.id,
              accountName: page.name,
              accessToken: tokenData.access_token,
              tokenExpiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : null,
              igBusinessId: igData.instagram_business_account.id,
              metaPageId: page.id,
              userId: userId as string,
            });
          }
        }
      }
      
      res.redirect('/?connected=instagram');
    } catch (error) {
      console.error('Instagram OAuth error:', error);
      res.redirect('/?error=instagram_oauth_failed');
    }
  });

  // Social Posts routes
  app.get('/api/social-posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const posts = await storage.getSocialPosts(userId);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching social posts:", error);
      res.status(500).json({ message: "Failed to fetch social posts" });
    }
  });

  app.post('/api/social-posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const postData = insertSocialPostSchema.parse(req.body);
      
      const post = await storage.createSocialPost({
        ...postData,
        userId,
      });
      
      res.json(post);
    } catch (error) {
      console.error("Error creating social post:", error);
      res.status(500).json({ message: "Failed to create social post" });
    }
  });

  app.put('/api/social-posts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const updateData = insertSocialPostSchema.partial().parse(req.body);
      
      const post = await storage.updateSocialPost(id, updateData, userId);
      res.json(post);
    } catch (error) {
      console.error("Error updating social post:", error);
      res.status(500).json({ message: "Failed to update social post" });
    }
  });

  app.delete('/api/social-posts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      await storage.deleteSocialPost(id, userId);
      res.json({ message: "Social post deleted successfully" });
    } catch (error) {
      console.error("Error deleting social post:", error);
      res.status(500).json({ message: "Failed to delete social post" });
    }
  });

  // Publish post immediately
  app.post('/api/social-posts/:id/publish', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      const post = await storage.getSocialPost(id, userId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }

      // Queue for immediate publishing
      await storage.createJob({
        type: 'publish_post',
        parameters: { postId: id },
        priority: 1,
        maxRetries: 3,
        userId,
      });

      await storage.updateSocialPost(id, { status: 'publishing' }, userId);
      
      res.json({ message: "Post queued for publishing" });
    } catch (error) {
      console.error("Error publishing post:", error);
      res.status(500).json({ message: "Failed to publish post" });
    }
  });

  // Smart Link Generation & UTM Tracking routes
  app.post('/api/links/generate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const linkData = insertSmartLinkSchema.parse(req.body);
      
      // Generate UTM parameters
      const utmParams = new URLSearchParams();
      utmParams.append('utm_campaign', linkData.campaign);
      utmParams.append('utm_source', linkData.source);
      utmParams.append('utm_medium', linkData.medium);
      if (linkData.content) utmParams.append('utm_content', linkData.content);
      if (linkData.term) utmParams.append('utm_term', linkData.term);

      // Create smart URL with UTM parameters
      const smartUrl = linkData.originalUrl + (linkData.originalUrl.includes('?') ? '&' : '?') + utmParams.toString();
      
      // Store link for tracking
      const link = await storage.createSmartLink({
        ...linkData,
        smartUrl,
        userId,
      });

      res.json(link);
    } catch (error) {
      console.error("Error generating smart link:", error);
      res.status(500).json({ message: "Failed to generate smart link" });
    }
  });

  app.get('/api/links', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const links = await storage.getSmartLinks(userId);
      res.json(links);
    } catch (error) {
      console.error("Error fetching smart links:", error);
      res.status(500).json({ message: "Failed to fetch smart links" });
    }
  });

  app.get('/api/links/:id/analytics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      const analytics = await storage.getLinkAnalytics(id, userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching link analytics:", error);
      res.status(500).json({ message: "Failed to fetch link analytics" });
    }
  });

  // Track link clicks via shortCode (public endpoint)
  app.get('/l/:shortCode', async (req, res) => {
    try {
      const { shortCode } = req.params;
      const userAgent = req.headers['user-agent'] || '';
      const referer = req.headers.referer || '';
      const ip = req.ip || req.connection.remoteAddress || '';
      
      // Get the link by shortCode
      const link = await storage.getSmartLinkByShortCode(shortCode);
      if (!link) {
        return res.status(404).json({ message: "Link not found" });
      }
      
      // Record click
      await storage.recordLinkClick({
        linkId: link.id,
        userAgent,
        referer,
        ipAddress: ip,
        userId: link.userId,
      });

      // Redirect to the smart URL (original URL with UTM params)
      res.redirect(302, link.smartUrl);
    } catch (error) {
      console.error("Error tracking link click:", error);
      res.status(500).json({ message: "Failed to track link click" });
    }
  });

  // Track link clicks by ID (public endpoint for analytics)
  app.get('/api/track/:linkId', async (req, res) => {
    try {
      const { linkId } = req.params;
      const userAgent = req.headers['user-agent'] || '';
      const referer = req.headers.referer || '';
      const ip = req.ip || req.connection.remoteAddress || '';
      
      // Get the link first to verify it exists
      const link = await storage.getSmartLinkById(linkId);
      if (!link) {
        return res.status(404).json({ message: "Link not found" });
      }
      
      // Record click
      await storage.recordLinkClick({
        linkId,
        userAgent,
        referer,
        ipAddress: ip,
        userId: link.userId, // Get userId from the link
      });

      // Redirect to the smart URL (original URL with UTM params)
      res.redirect(302, link.smartUrl);
    } catch (error) {
      console.error("Error tracking link click:", error);
      res.status(500).json({ message: "Failed to track link click" });
    }
  });

  // Campaign Management routes
  app.get('/api/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaigns = await storage.getCampaigns(userId);
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post('/api/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaignData = insertCampaignSchema.parse(req.body);
      
      const campaign = await storage.createCampaign({
        ...campaignData,
        type: 'social', // Default type for autopilot campaigns
        userId,
      });
      
      res.json(campaign);
    } catch (error) {
      console.error("Error creating campaign:", error);
      res.status(500).json({ message: "Failed to create campaign" });
    }
  });

  app.put('/api/campaigns/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const updateData = insertCampaignSchema.partial().parse(req.body);
      
      const campaign = await storage.updateCampaign(id, updateData, userId);
      res.json(campaign);
    } catch (error) {
      console.error("Error updating campaign:", error);
      res.status(500).json({ message: "Failed to update campaign" });
    }
  });

  app.delete('/api/campaigns/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      await storage.deleteCampaign(id, userId);
      res.json({ message: "Campaign deleted successfully" });
    } catch (error) {
      console.error("Error deleting campaign:", error);
      res.status(500).json({ message: "Failed to delete campaign" });
    }
  });

  // Bulk posting scheduler endpoint
  app.post('/api/schedule-bulk-posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { content, assetId, hashtags, accountIds, scheduleType, timeSlots, promoteWithAds, adBudgetDaily } = req.body;
      
      if (!accountIds || accountIds.length === 0) {
        return res.status(400).json({ message: "At least one account is required" });
      }

      const createdPosts = [];
      
      for (const accountId of accountIds) {
        let scheduledFor = null;
        
        if (scheduleType === 'immediate') {
          scheduledFor = new Date();
        } else if (scheduleType === 'optimal') {
          // Use optimal timing for each platform
          const account = await storage.getAccount(accountId, userId);
          if (account) {
            // Set optimal posting time based on platform
            const now = new Date();
            const optimalHour = account.platform === 'instagram' ? 11 : 
                               account.platform === 'tiktok' ? 18 :
                               account.platform === 'youtube' ? 14 : 10;
            scheduledFor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), optimalHour, 0, 0);
            // If optimal time has passed today, schedule for tomorrow
            if (scheduledFor <= now) {
              scheduledFor.setDate(scheduledFor.getDate() + 1);
            }
          }
        } else if (scheduleType === 'staggered' && timeSlots?.length) {
          // Use random time slot from provided slots
          const randomSlot = timeSlots[Math.floor(Math.random() * timeSlots.length)];
          scheduledFor = new Date(randomSlot);
        }

        const post = await storage.createPost({
          content,
          accountId, // Use single accountId as per schema
          assetId: assetId || null,
          hashtags: hashtags || [],
          scheduledAt: scheduledFor,
          status: scheduledFor ? 'scheduled' : 'draft',
          userId,
        });
        
        // Auto-Ads Booster: Create ad campaign if enabled
        if (promoteWithAds && adBudgetDaily && post) {
          const account = await storage.getAccount(accountId, userId);
          if (account) {
            try {
              await createAdCampaign(account, post, adBudgetDaily, userId);
            } catch (error) {
              console.error(`Failed to create ad for post ${post.id}:`, error);
            }
          }
        }
        
        createdPosts.push(post);
      }
      
      res.json({ 
        message: "Posts scheduled successfully", 
        count: createdPosts.length,
        posts: createdPosts 
      });
    } catch (error) {
      console.error("Error scheduling bulk posts:", error);
      res.status(500).json({ message: "Failed to schedule bulk posts" });
    }
  });

  // Stripe Checkout Session Creation
  app.post('/api/create-checkout-session', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { productId, quantity = 1 } = req.body;
      
      if (!stripe) {
        return res.status(500).json({ message: "Stripe not configured" });
      }
      
      const product = await storage.getProduct(productId, userId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: product.currency || 'USD',
            product_data: {
              name: product.name,
              description: product.description || undefined,
              images: product.imageUrl ? [product.imageUrl] : undefined,
            },
            unit_amount: Math.round(product.price * 100), // Convert to cents
          },
          quantity,
        }],
        mode: 'payment',
        success_url: `${req.protocol}://${req.hostname}/products?success=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.protocol}://${req.hostname}/products?canceled=true`,
        metadata: {
          productId,
          userId,
          quantity: quantity.toString(),
        },
      });

      res.json({ 
        checkoutUrl: session.url,
        sessionId: session.id 
      });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  // Webhooks
  app.post('/webhooks/stripe', async (req, res) => {
    try {
      if (!stripe) {
        return res.status(500).json({ message: "Stripe not configured" });
      }
      
      const sig = req.headers['stripe-signature'];
      let event;

      try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      } catch (err: any) {
        console.log(`Webhook signature verification failed: ${err.message}`);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const { productId, userId, quantity } = session.metadata;

        // Create order record
        await storage.createOrder({
          productId,
          amount: session.amount_total / 100, // Convert from cents
          quantity: parseInt(quantity),
          currency: session.currency || 'USD',
          stripeSessionId: session.id,
          status: 'paid',
          userId,
          customerEmail: session.customer_details?.email,
          customerName: session.customer_details?.name,
        });

        // TODO: Create shipping label if SHIPPO_TOKEN exists
        // if (process.env.SHIPPO_TOKEN) {
        //   const label = await createShippingLabel(session);
        // }
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ message: 'Webhook handler failed' });
    }
  });

  app.post('/webhooks/meta', async (req, res) => {
    // Handle Meta webhook events (subscription validation, etc.)
    res.json({ received: true });
  });

  app.post('/webhooks/tiktok', async (req, res) => {
    // Handle TikTok webhook events if available
    res.json({ received: true });
  });

  app.post('/webhooks/youtube', async (req, res) => {
    // Handle YouTube webhook events if available
    res.json({ received: true });
  });

  // Product routes
  app.get('/api/products', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const productsList = await storage.getProducts(userId);
      res.json(productsList);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get('/api/products/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const product = await storage.getProduct(req.params.id, userId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post('/api/products', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct({ ...productData, userId });
      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(400).json({ message: "Failed to create product" });
    }
  });

  app.put('/api/products/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const productData = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(req.params.id, productData, userId);
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(400).json({ message: "Failed to update product" });
    }
  });

  app.delete('/api/products/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteProduct(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Customer routes
  app.get('/api/customers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const customersList = await storage.getCustomers(userId);
      res.json(customersList);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.post('/api/customers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer({ ...customerData, userId });
      res.json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(400).json({ message: "Failed to create customer" });
    }
  });

  app.put('/api/customers/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const customerData = insertCustomerSchema.partial().parse(req.body);
      const customer = await storage.updateCustomer(req.params.id, customerData, userId);
      res.json(customer);
    } catch (error) {
      console.error("Error updating customer:", error);
      res.status(400).json({ message: "Failed to update customer" });
    }
  });

  app.delete('/api/customers/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteCustomer(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  // Campaign routes
  app.get('/api/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaignsList = await storage.getCampaigns(userId);
      res.json(campaignsList);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post('/api/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaignData = insertCampaignSchema.parse(req.body);
      const campaign = await storage.createCampaign({ ...campaignData, userId });
      res.json(campaign);
    } catch (error) {
      console.error("Error creating campaign:", error);
      res.status(400).json({ message: "Failed to create campaign" });
    }
  });

  app.put('/api/campaigns/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaignData = insertCampaignSchema.partial().parse(req.body);
      const campaign = await storage.updateCampaign(req.params.id, campaignData, userId);
      res.json(campaign);
    } catch (error) {
      console.error("Error updating campaign:", error);
      res.status(400).json({ message: "Failed to update campaign" });
    }
  });

  app.delete('/api/campaigns/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteCampaign(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting campaign:", error);
      res.status(500).json({ message: "Failed to delete campaign" });
    }
  });

  // Job routes
  app.get('/api/jobs', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const jobsList = await storage.getJobs(userId);
      res.json(jobsList);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.post('/api/jobs/daily', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Simulate daily loop execution
      const startTime = new Date();
      
      // Create or update daily loop job
      const existingJobs = await storage.getJobs(userId);
      let dailyLoopJob = existingJobs.find(job => job.type === 'daily_loop');
      
      if (!dailyLoopJob) {
        dailyLoopJob = await storage.createJob({
          name: "Daily Marketing Loop",
          description: "Automated trend analysis, content generation, and distribution pipeline",
          type: "daily_loop",
          status: "active",
          userId,
        });
      }

      // Update job with current run
      const duration = Math.floor((Date.now() - startTime.getTime()) / 1000);
      await storage.updateJob(dailyLoopJob.id, {
        lastRun: new Date(),
        duration: duration + 2, // Add 2 seconds for simulation
        status: "completed",
      }, userId);

      res.json({ 
        message: "Daily loop executed successfully", 
        duration: duration + 2,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error running daily loop:", error);
      res.status(500).json({ message: "Failed to run daily loop" });
    }
  });

  // Sales routes
  app.get('/api/sales', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const salesList = await storage.getSales(userId);
      res.json(salesList);
    } catch (error) {
      console.error("Error fetching sales:", error);
      res.status(500).json({ message: "Failed to fetch sales" });
    }
  });

  // Video Content routes
  app.get('/api/videos', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const videos = await storage.getVideoContent(userId);
      res.json(videos);
    } catch (error) {
      console.error("Error fetching videos:", error);
      res.status(500).json({ message: "Failed to fetch videos" });
    }
  });

  app.post('/api/videos/upload', isAuthenticated, upload.single('video'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "No video file provided" });
      }

      // Create initial video record
      const videoData = {
        title: req.body.title || file.originalname,
        description: req.body.description || '',
        filePath: file.path,
        fileSize: file.size,
        format: path.extname(file.originalname).substring(1),
        status: 'processing' as const,
        tags: req.body.tags ? req.body.tags.split(',').map((tag: string) => tag.trim()) : [],
        userId,
      };

      const video = await storage.createVideoContent(videoData);

      // Process video in background (generate thumbnail, get metadata)
      processVideoInBackground(video.id, file.path, userId);

      res.json(video);
    } catch (error) {
      console.error("Error uploading video:", error);
      res.status(500).json({ message: "Failed to upload video" });
    }
  });

  app.delete('/api/videos/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const video = await storage.getVideoContentById(req.params.id, userId);
      
      if (video && video.filePath) {
        // Delete physical file
        if (fs.existsSync(video.filePath)) {
          fs.unlinkSync(video.filePath);
        }
        // Delete thumbnail if exists
        if (video.thumbnailPath && fs.existsSync(video.thumbnailPath)) {
          fs.unlinkSync(video.thumbnailPath);
        }
      }
      
      await storage.deleteVideoContent(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting video:", error);
      res.status(500).json({ message: "Failed to delete video" });
    }
  });

  // Social Media Account routes
  app.get('/api/social-accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accounts = await storage.getSocialMediaAccounts(userId);
      res.json(accounts);
    } catch (error) {
      console.error("Error fetching social media accounts:", error);
      res.status(500).json({ message: "Failed to fetch social media accounts" });
    }
  });

  app.post('/api/social-accounts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const accountData = insertSocialMediaAccountSchema.parse(req.body);
      const account = await storage.createSocialMediaAccount({ ...accountData, userId });
      res.json(account);
    } catch (error) {
      console.error("Error creating social media account:", error);
      res.status(400).json({ message: "Failed to create social media account" });
    }
  });

  app.delete('/api/social-accounts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteSocialMediaAccount(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting social media account:", error);
      res.status(500).json({ message: "Failed to delete social media account" });
    }
  });

  // Social Media Posts routes
  app.get('/api/social-posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const posts = await storage.getSocialMediaPosts(userId);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching social media posts:", error);
      res.status(500).json({ message: "Failed to fetch social media posts" });
    }
  });

  app.post('/api/social-posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const postData = insertSocialMediaPostSchema.parse(req.body);
      const post = await storage.createSocialMediaPost({ ...postData, userId });
      
      // Simulate posting to social media platforms
      // In a real implementation, this would call platform APIs
      if (!postData.scheduledAt) {
        // If posting immediately, update status to published
        await storage.updateSocialMediaPost(post.id, {
          status: 'published',
          publishedAt: new Date(),
          platformPostId: `mock_${post.id}_${Date.now()}`, // Mock external ID
        }, userId);
      }
      
      res.json(post);
    } catch (error) {
      console.error("Error creating social media post:", error);
      res.status(400).json({ message: "Failed to create social media post" });
    }
  });

  // Video Analytics routes
  app.get('/api/analytics/videos', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const videos = await storage.getVideoContent(userId);
      
      // Calculate video analytics
      const totalVideos = videos.length;
      const readyVideos = videos.filter(v => v.status === 'ready').length;
      const totalDuration = videos.reduce((sum, v) => sum + (v.duration || 0), 0);
      const totalSize = videos.reduce((sum, v) => sum + (v.fileSize || 0), 0);
      
      const analytics = {
        totalVideos,
        readyVideos,
        processingVideos: videos.filter(v => v.status === 'processing').length,
        failedVideos: videos.filter(v => v.status === 'failed').length,
        totalDuration,
        totalSize,
        averageDuration: totalVideos > 0 ? Math.round(totalDuration / totalVideos) : 0,
        recentUploads: videos.filter(v => 
          v.createdAt && new Date(v.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
        ).length,
      };
      
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching video analytics:", error);
      res.status(500).json({ message: "Failed to fetch video analytics" });
    }
  });

  // Social Media Analytics routes
  app.get('/api/analytics/social', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const posts = await storage.getSocialMediaPosts(userId);
      const accounts = await storage.getSocialMediaAccounts(userId);
      
      // Calculate social media analytics
      const totalPosts = posts.length;
      const publishedPosts = posts.filter(p => p.status === 'published').length;
      const scheduledPosts = posts.filter(p => p.status === 'scheduled').length;
      const totalAccounts = accounts.length;
      const activeAccounts = accounts.filter(a => a.isActive).length;
      
      // Calculate engagement metrics (mock data for now)
      const totalEngagement = posts.reduce((sum, post) => {
        const engagement = post.engagement as any;
        if (!engagement) return sum;
        return sum + (engagement.likes || 0) + (engagement.comments || 0) + (engagement.shares || 0);
      }, 0);
      
      const platformBreakdown = accounts.reduce((acc, account) => {
        const platform = account.platform;
        const platformPosts = posts.filter(p => p.accountId === account.id);
        acc[platform] = {
          accounts: (acc[platform]?.accounts || 0) + 1,
          posts: platformPosts.length,
          published: platformPosts.filter(p => p.status === 'published').length,
        };
        return acc;
      }, {} as Record<string, any>);
      
      const analytics = {
        totalPosts,
        publishedPosts,
        scheduledPosts,
        draftPosts: posts.filter(p => p.status === 'draft').length,
        totalAccounts,
        activeAccounts,
        totalEngagement,
        averageEngagement: publishedPosts > 0 ? Math.round(totalEngagement / publishedPosts) : 0,
        platformBreakdown,
        recentPosts: posts.filter(p => 
          p.createdAt && new Date(p.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
        ).length,
      };
      
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching social media analytics:", error);
      res.status(500).json({ message: "Failed to fetch social media analytics" });
    }
  });

  // Content Scheduling routes
  app.get('/api/scheduled-content', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const scheduledPosts = await storage.getScheduledPosts(userId);
      res.json(scheduledPosts);
    } catch (error) {
      console.error("Error fetching scheduled content:", error);
      res.status(500).json({ message: "Failed to fetch scheduled content" });
    }
  });

  app.post('/api/schedule-bulk-posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { videoId, accountIds, content, hashtags, scheduleType, timeSlots } = req.body;
      
      const posts = [];
      
      for (const accountId of accountIds) {
        let scheduledAt;
        
        if (scheduleType === 'immediate') {
          scheduledAt = new Date();
        } else if (scheduleType === 'staggered' && timeSlots) {
          // Stagger posts across different time slots
          const slotIndex = accountIds.indexOf(accountId);
          scheduledAt = new Date(timeSlots[slotIndex % timeSlots.length]);
        } else if (scheduleType === 'optimal') {
          // Schedule at optimal times for each platform
          const account = await storage.getSocialMediaAccountById(accountId, userId);
          scheduledAt = getOptimalPostTime(account?.platform || 'instagram');
        }
        
        const postData = {
          content,
          accountId,
          videoContentId: videoId || null,
          hashtags: hashtags || [],
          scheduledAt,
          status: 'scheduled' as const,
          userId,
        };
        
        const post = await storage.createSocialMediaPost(postData);
        posts.push(post);
      }
      
      res.json({ posts, count: posts.length });
    } catch (error) {
      console.error("Error scheduling bulk posts:", error);
      res.status(400).json({ message: "Failed to schedule posts" });
    }
  });

  // Stripe payment routes
  app.post("/api/create-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const { amount, productId, customerId } = req.body;
      const userId = req.user.claims.sub;

      if (!stripe) {
        return res.status(500).json({ message: "Stripe not configured" });
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          userId,
          productId: productId || '',
          customerId: customerId || '',
        },
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  app.post('/api/get-or-create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (!stripe) {
        return res.status(500).json({ message: "Stripe not configured" });
      }

      if (user.stripeSubscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
        const latestInvoice = subscription.latest_invoice as Stripe.Invoice;
        const paymentIntent = latestInvoice?.payment_intent as Stripe.PaymentIntent;
        
        res.json({
          subscriptionId: subscription.id,
          clientSecret: paymentIntent?.client_secret,
        });
        return;
      }

      if (!user.email) {
        return res.status(400).json({ message: 'No user email on file' });
      }

      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      });

      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{
          price: process.env.STRIPE_PRICE_ID || 'price_1234567890',
        }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      await storage.updateUserStripeInfo(userId, customer.id, subscription.id);

      const latestInvoice = subscription.latest_invoice as Stripe.Invoice;
      const paymentIntent = latestInvoice?.payment_intent as Stripe.PaymentIntent;
      
      res.json({
        subscriptionId: subscription.id,
        clientSecret: paymentIntent?.client_secret,
      });
    } catch (error: any) {
      console.error("Error creating subscription:", error);
      res.status(400).json({ error: { message: error.message } });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
