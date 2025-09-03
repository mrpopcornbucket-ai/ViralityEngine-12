import { sql } from 'drizzle-orm';
import {
  index,
  text,
  sqliteTable,
  integer,
  real,
  blob,
} from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (mandatory for Replit Auth)
export const sessions = sqliteTable(
  "sessions",
  {
    sid: text("sid").primaryKey(),
    sess: text("sess", { mode: 'json' }).notNull(),
    expire: integer("expire", { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    expireIdx: index("IDX_session_expire").on(table.expire),
  }),
);

// User storage table (mandatory for Replit Auth)  
export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Assets table (new for autopilot)
export const assets = sqliteTable("assets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  type: text("type", { enum: ["video", "image"] }).notNull(),
  storagePath: text("storage_path").notNull(),
  title: text("title", { length: 255 }).notNull(),
  caption: text("caption"),
  ctaText: text("cta_text"), // "Buy Now", "Learn More", etc.
  ctaUrl: text("cta_url"), // Stripe/Shopify/Checkout URL
  fileSize: integer("file_size"),
  duration: integer("duration"), // for videos, in seconds
  thumbnailPath: text("thumbnail_path"),
  format: text("format"), // mp4, jpg, png, etc.
  resolution: text("resolution"), // 1920x1080, etc.
  status: text("status", { enum: ["uploading", "processing", "ready", "failed"] }).default("uploading"),
  tags: text("tags", { mode: 'json' }).$type<string[]>(),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Products table
export const products = sqliteTable("products", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name", { length: 255 }).notNull(),
  description: text("description"),
  price: real("price").notNull(),
  status: text("status", { enum: ["active", "draft", "inactive"] }).default("draft"),
  imageUrl: text("image_url"),
  category: text("category"),
  features: text("features", { mode: 'json' }).$type<string[]>(),
  productUrl: text("product_url"), // Shopify or external product URL
  inventory: integer("inventory").default(0),
  currency: text("currency").default("USD"),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Campaigns table (enhanced for autopilot)
export const campaigns = sqliteTable("campaigns", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name", { length: 255 }).notNull(),
  description: text("description"),
  type: text("type", { enum: ["email", "social", "paid", "content"] }).notNull(),
  status: text("status", { enum: ["active", "paused", "completed", "draft"] }).default("draft"),
  budget: real("budget"),
  spent: real("spent").default(0),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  conversions: integer("conversions").default(0),
  startDate: integer("start_date", { mode: 'timestamp' }),
  endDate: integer("end_date", { mode: 'timestamp' }),
  // Auto-ads fields
  metaAdCampaignId: text("meta_ad_campaign_id"),
  tiktokAdCampaignId: text("tiktok_ad_campaign_id"),
  youtubeAdCampaignId: text("youtube_ad_campaign_id"),
  adBudgetDaily: real("ad_budget_daily"),
  autoScaleEnabled: integer("auto_scale_enabled", { mode: 'boolean' }).default(false),
  targetCPA: real("target_cpa"), // Target cost per acquisition
  targetROAS: real("target_roas"), // Target return on ad spend
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Posts table (enhanced for autopilot)
export const posts = sqliteTable("posts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  content: text("content").notNull(),
  assetId: text("asset_id").references(() => assets.id),
  accountId: text("account_id").notNull().references(() => accounts.id),
  campaignId: text("campaign_id").references(() => campaigns.id),
  platformPostId: text("platform_post_id"), // ID from platform after posting
  scheduledAt: integer("scheduled_at", { mode: 'timestamp' }),
  publishedAt: integer("published_at", { mode: 'timestamp' }),
  status: text("status", { enum: ["draft", "scheduled", "published", "failed"] }).default("draft"),
  hashtags: text("hashtags", { mode: 'json' }).$type<string[]>(),
  smartLinkId: text("smart_link_id").references(() => links.id),
  engagement: text("engagement", { mode: 'json' }).$type<{
    views?: number;
    likes?: number; 
    comments?: number;
    shares?: number;
    clicks?: number;
    impressions?: number;
  }>(),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Accounts table (social media accounts)
export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  platform: text("platform", { enum: ["instagram", "tiktok", "youtube", "reddit", "facebook", "twitter"] }).notNull(),
  accountId: text("account_id").notNull(), // Platform-specific account ID
  accountName: text("account_name").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: integer("token_expires_at", { mode: 'timestamp' }),
  isActive: integer("is_active", { mode: 'boolean' }).default(true),
  // Platform-specific fields
  igBusinessId: text("ig_business_id"), // Instagram Business ID
  metaPageId: text("meta_page_id"), // Meta Page ID
  tiktokAdvertiserId: text("tiktok_advertiser_id"),
  ytChannelId: text("yt_channel_id"), // YouTube Channel ID
  redditUsername: text("reddit_username"),
  metaAdAccountId: text("meta_ad_account_id"),
  metaPixelId: text("meta_pixel_id"),
  googleAdsCustomerId: text("google_ads_customer_id"),
  lastSyncAt: integer("last_sync_at", { mode: 'timestamp' }),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Smart Links table (for UTM tracking and analytics)
export const smartLinks = sqliteTable("smart_links", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  originalUrl: text("original_url").notNull(),
  smartUrl: text("smart_url").notNull(), // URL with UTM parameters
  shortCode: text("short_code").unique().$defaultFn(() => Math.random().toString(36).substring(2, 8)), // e.g., "abc123"
  campaign: text("campaign").notNull(),
  source: text("source").notNull(),
  medium: text("medium").notNull(),
  content: text("content"),
  term: text("term"),
  clicks: integer("clicks").default(0),
  conversions: integer("conversions").default(0),
  revenue: real("revenue").default(0),
  analytics: text("analytics", { mode: 'json' }).$type<{
    clickCount: number;
    conversionCount: number;
    clickThroughRate: number;
    conversionRate: number;
    topSources: Array<{ source: string; clicks: number }>;
    topCountries: Array<{ country: string; clicks: number }>;
  }>(),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const linkClicks = sqliteTable("link_clicks", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  linkId: text("link_id").notNull().references(() => smartLinks.id, { onDelete: "cascade" }),
  userAgent: text("user_agent"),
  referer: text("referer"),
  ipAddress: text("ip_address"),
  country: text("country"),
  city: text("city"),
  timestamp: integer("timestamp", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  userId: text("user_id").notNull().references(() => users.id),
});

// Legacy links table (keeping for compatibility)
export const links = sqliteTable("links", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  shortCode: text("short_code").unique().notNull(), // e.g., "abc123"
  originalUrl: text("original_url").notNull(),
  smartUrl: text("smart_url").notNull(), // Full shortened URL
  assetId: text("asset_id").references(() => assets.id),
  campaignId: text("campaign_id").references(() => campaigns.id),
  clicks: integer("clicks").default(0),
  uniqueClicks: integer("unique_clicks").default(0),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Metrics table (for analytics)
export const metrics = sqliteTable("metrics", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  entityType: text("entity_type", { enum: ["post", "campaign", "asset", "account"] }).notNull(),
  entityId: text("entity_id").notNull(),
  platform: text("platform"),
  metricType: text("metric_type").notNull(), // views, likes, clicks, conversions, etc.
  value: real("value").notNull(),
  timestamp: integer("timestamp", { mode: 'timestamp' }).notNull(),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Orders table (for e-commerce tracking)
export const orders = sqliteTable("orders", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  productId: text("product_id").notNull().references(() => products.id),
  customerId: text("customer_id").references(() => customers.id),
  amount: real("amount").notNull(),
  quantity: integer("quantity").default(1),
  currency: text("currency").default("USD"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeSessionId: text("stripe_session_id"),
  status: text("status", { enum: ["pending", "paid", "failed", "refunded", "shipped"] }).default("pending"),
  shippingStatus: text("shipping_status", { enum: ["pending", "shipped", "delivered", "returned"] }),
  trackingUrl: text("tracking_url"),
  shippoLabelId: text("shippo_label_id"),
  smartLinkId: text("smart_link_id").references(() => links.id), // Attribution
  lastClickedPostId: text("last_clicked_post_id").references(() => posts.id), // Attribution
  customerEmail: text("customer_email"),
  customerName: text("customer_name"),
  shippingAddress: text("shipping_address", { mode: 'json' }).$type<{
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  }>(),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Customers table (enhanced)
export const customers = sqliteTable("customers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  company: text("company"),
  status: text("status", { enum: ["active", "inactive", "prospect"] }).default("prospect"),
  totalSpent: real("total_spent").default(0),
  orderCount: integer("order_count").default(0),
  lastPurchaseAt: integer("last_purchase_at", { mode: 'timestamp' }),
  acquisitionSource: text("acquisition_source"), // utm_source from first click
  acquisitionPostId: text("acquisition_post_id").references(() => posts.id),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Jobs table (enhanced for scheduling)
export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name", { length: 255 }).notNull(),
  description: text("description"),
  type: text("type", { enum: ["scheduled_post", "metric_sync", "auto_scale", "webhook_process"] }).notNull(),
  status: text("status", { enum: ["active", "paused", "completed", "failed"] }).default("active"),
  cronExpression: text("cron_expression"), // For recurring jobs
  scheduledAt: integer("scheduled_at", { mode: 'timestamp' }),
  lastRunAt: integer("last_run_at", { mode: 'timestamp' }),
  nextRunAt: integer("next_run_at", { mode: 'timestamp' }),
  duration: integer("duration"), // Last run duration in seconds
  payload: text("payload", { mode: 'json' }).$type<any>(), // Job-specific data
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  assets: many(assets),
  products: many(products),
  campaigns: many(campaigns),
  posts: many(posts),
  accounts: many(accounts),
  links: many(links),
  metrics: many(metrics),
  orders: many(orders),
  customers: many(customers),
  jobs: many(jobs),
}));

export const assetsRelations = relations(assets, ({ one, many }) => ({
  user: one(users, { fields: [assets.userId], references: [users.id] }),
  posts: many(posts),
  links: many(links),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  user: one(users, { fields: [products.userId], references: [users.id] }),
  orders: many(orders),
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  user: one(users, { fields: [campaigns.userId], references: [users.id] }),
  posts: many(posts),
  links: many(links),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  user: one(users, { fields: [posts.userId], references: [users.id] }),
  asset: one(assets, { fields: [posts.assetId], references: [assets.id] }),
  account: one(accounts, { fields: [posts.accountId], references: [accounts.id] }),
  campaign: one(campaigns, { fields: [posts.campaignId], references: [campaigns.id] }),
  smartLink: one(links, { fields: [posts.smartLinkId], references: [links.id] }),
  metrics: many(metrics),
  attributedOrders: many(orders),
}));

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
  posts: many(posts),
  metrics: many(metrics),
}));

export const linksRelations = relations(links, ({ one, many }) => ({
  user: one(users, { fields: [links.userId], references: [users.id] }),
  asset: one(assets, { fields: [links.assetId], references: [assets.id] }),
  campaign: one(campaigns, { fields: [links.campaignId], references: [campaigns.id] }),
  orders: many(orders),
  metrics: many(metrics),
}));

export const metricsRelations = relations(metrics, ({ one }) => ({
  user: one(users, { fields: [metrics.userId], references: [users.id] }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  product: one(products, { fields: [orders.productId], references: [products.id] }),
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  smartLink: one(links, { fields: [orders.smartLinkId], references: [links.id] }),
  attributionPost: one(posts, { fields: [orders.lastClickedPostId], references: [posts.id] }),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  user: one(users, { fields: [customers.userId], references: [users.id] }),
  orders: many(orders),
  acquisitionPost: one(posts, { fields: [customers.acquisitionPostId], references: [posts.id] }),
}));

export const jobsRelations = relations(jobs, ({ one }) => ({
  user: one(users, { fields: [jobs.userId], references: [users.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAssetSchema = createInsertSchema(assets).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSmartLinkSchema = createInsertSchema(smartLinks).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLinkClickSchema = createInsertSchema(linkClicks).omit({
  id: true,
  userId: true,
  timestamp: true,
});

export const insertLinkSchema = createInsertSchema(links).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMetricSchema = createInsertSchema(metrics).omit({
  id: true,
  userId: true,
  createdAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type Asset = typeof assets.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Campaign = typeof campaigns.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Account = typeof accounts.$inferSelect;
export type InsertSmartLink = z.infer<typeof insertSmartLinkSchema>;
export type SmartLink = typeof smartLinks.$inferSelect;
export type InsertLinkClick = z.infer<typeof insertLinkClickSchema>;
export type LinkClick = typeof linkClicks.$inferSelect;
export type InsertLink = z.infer<typeof insertLinkSchema>;
export type Link = typeof links.$inferSelect;
export type InsertMetric = z.infer<typeof insertMetricSchema>;
export type Metric = typeof metrics.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobs.$inferSelect;