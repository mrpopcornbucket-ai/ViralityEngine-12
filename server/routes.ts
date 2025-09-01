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
  insertSocialMediaAccountSchema,
  insertVideoContentSchema,
  insertSocialMediaPostSchema,
} from "@shared/schema";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import path from "path";
import fs from "fs";

// Set FFmpeg path
if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

// Configure multer for video uploads
const multerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads/videos';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: multerStorage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|avi|mkv|mov|wmv|flv|webm/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

// Background video processing function
async function processVideoInBackground(videoId: string, filePath: string, userId: string) {
  try {
    // Generate thumbnail
    const thumbnailDir = './uploads/thumbnails';
    if (!fs.existsSync(thumbnailDir)) {
      fs.mkdirSync(thumbnailDir, { recursive: true });
    }
    
    const thumbnailPath = path.join(thumbnailDir, `thumb-${videoId}.jpg`);
    
    // Get video metadata and generate thumbnail
    ffmpeg(filePath)
      .screenshots({
        timestamps: ['00:00:01'],
        filename: `thumb-${videoId}.jpg`,
        folder: thumbnailDir,
        size: '320x240'
      })
      .on('end', async () => {
        // Get video duration and resolution
        ffmpeg.ffprobe(filePath, async (err, metadata) => {
          if (!err && metadata?.format?.duration) {
            await storage.updateVideoContent(videoId, {
              duration: Math.round(metadata.format.duration),
              resolution: metadata.streams[0]?.width && metadata.streams[0]?.height 
                ? `${metadata.streams[0].width}x${metadata.streams[0].height}` 
                : undefined,
              thumbnailPath,
              status: 'ready'
            }, userId);
          } else {
            await storage.updateVideoContent(videoId, {
              thumbnailPath,
              status: 'ready'
            }, userId);
          }
        });
      })
      .on('error', async (err) => {
        console.error('Thumbnail generation failed:', err);
        await storage.updateVideoContent(videoId, {
          status: 'failed'
        }, userId);
      });
  } catch (error) {
    console.error('Video processing failed:', error);
    await storage.updateVideoContent(videoId, {
      status: 'failed'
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

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-08-27.basil",
});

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

      if (!process.env.STRIPE_SECRET_KEY) {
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

      if (!process.env.STRIPE_SECRET_KEY) {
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
