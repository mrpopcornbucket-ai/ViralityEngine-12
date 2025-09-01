import {
  users,
  assets,
  products,
  campaigns,
  posts,
  accounts,
  links,
  smartLinks,
  linkClicks,
  metrics,
  orders,
  customers,
  jobs,
  type User,
  type UpsertUser,
  type Asset,
  type InsertAsset,
  type Product,
  type InsertProduct,
  type Campaign,
  type InsertCampaign,
  type Post,
  type InsertPost,
  type Account,
  type InsertAccount,
  type Link,
  type InsertLink,
  type SmartLink,
  type InsertSmartLink,
  type LinkClick,
  type InsertLinkClick,
  type Metric,
  type InsertMetric,
  type Order,
  type InsertOrder,
  type Customer,
  type InsertCustomer,
  type Job,
  type InsertJob,
} from "@shared/sqlite-schema";
import { db } from "./sqlite-db";
import { eq, desc, and, sql } from "drizzle-orm";
import { initializeDatabase } from "./init-sqlite";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User>;

  // Asset operations
  createAsset(asset: InsertAsset & { userId: string }): Promise<Asset>;
  getAssets(userId: string): Promise<Asset[]>;
  getAsset(id: string, userId: string): Promise<Asset | undefined>;
  updateAsset(id: string, asset: Partial<InsertAsset>, userId: string): Promise<Asset>;
  deleteAsset(id: string, userId: string): Promise<void>;

  // Product operations
  createProduct(product: InsertProduct & { userId: string }): Promise<Product>;
  getProducts(userId: string): Promise<Product[]>;
  getProduct(id: string, userId: string): Promise<Product | undefined>;
  updateProduct(id: string, product: Partial<InsertProduct>, userId: string): Promise<Product>;
  deleteProduct(id: string, userId: string): Promise<void>;

  // Campaign operations
  createCampaign(campaign: InsertCampaign & { userId: string }): Promise<Campaign>;
  getCampaigns(userId: string): Promise<Campaign[]>;
  getCampaign(id: string, userId: string): Promise<Campaign | undefined>;
  updateCampaign(id: string, campaign: Partial<InsertCampaign>, userId: string): Promise<Campaign>;
  deleteCampaign(id: string, userId: string): Promise<void>;

  // Post operations
  createPost(post: InsertPost & { userId: string }): Promise<Post>;
  getPosts(userId: string): Promise<Post[]>;
  getPost(id: string, userId: string): Promise<Post | undefined>;
  updatePost(id: string, post: Partial<InsertPost>, userId: string): Promise<Post>;
  deletePost(id: string, userId: string): Promise<void>;
  getScheduledPosts(): Promise<Post[]>;

  // Account operations
  createAccount(account: InsertAccount & { userId: string }): Promise<Account>;
  getAccounts(userId: string): Promise<Account[]>;
  getAccount(id: string, userId: string): Promise<Account | undefined>;
  updateAccount(id: string, account: Partial<InsertAccount>, userId: string): Promise<Account>;
  deleteAccount(id: string, userId: string): Promise<void>;

  // Smart Link operations  
  createSmartLink(link: InsertSmartLink & { userId: string }): Promise<SmartLink>;
  getSmartLinks(userId: string): Promise<SmartLink[]>;
  getSmartLinkById(id: string): Promise<SmartLink | undefined>;
  getSmartLinkByShortCode(shortCode: string): Promise<SmartLink | undefined>;
  getSmartLink(id: string, userId: string): Promise<SmartLink | undefined>;
  getLinkAnalytics(id: string, userId: string): Promise<any>;
  recordLinkClick(click: InsertLinkClick & { userId: string }): Promise<void>;

  // Legacy Link operations
  createLink(link: InsertLink & { userId: string }): Promise<Link>;
  getLinks(userId: string): Promise<Link[]>;

  // Scheduler operations
  getAllScheduledPosts(): Promise<Post[]>;

  // Order operations
  createOrder(order: InsertOrder & { userId: string }): Promise<Order>;
  getLink(id: string, userId: string): Promise<Link | undefined>;
  getLinkByShortCode(shortCode: string): Promise<Link | undefined>;
  incrementLinkClicks(id: string): Promise<void>;

  // Metric operations
  createMetric(metric: InsertMetric & { userId: string }): Promise<Metric>;
  getMetrics(userId: string, filters?: { entityType?: string; entityId?: string; platform?: string }): Promise<Metric[]>;

  // Order operations
  createOrder(order: InsertOrder & { userId: string }): Promise<Order>;
  getOrders(userId: string): Promise<Order[]>;
  getOrder(id: string, userId: string): Promise<Order | undefined>;
  updateOrder(id: string, order: Partial<InsertOrder>, userId: string): Promise<Order>;

  // Customer operations
  createCustomer(customer: InsertCustomer & { userId: string }): Promise<Customer>;
  getCustomers(userId: string): Promise<Customer[]>;
  getCustomer(id: string, userId: string): Promise<Customer | undefined>;
  getCustomerByEmail(email: string, userId: string): Promise<Customer | undefined>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>, userId: string): Promise<Customer>;

  // Job operations
  createJob(job: InsertJob & { userId: string }): Promise<Job>;
  getJobs(userId: string): Promise<Job[]>;
  getJob(id: string, userId: string): Promise<Job | undefined>;
  updateJob(id: string, job: Partial<InsertJob>, userId: string): Promise<Job>;
  deleteJob(id: string, userId: string): Promise<void>;
  getJobsToRun(): Promise<Job[]>;

  // Analytics operations
  getDashboardStats(userId: string): Promise<{
    totalRevenue: string;
    activeProducts: number;
    totalCustomers: number;
    activeCampaigns: number;
    totalAssets: number;
    connectedAccounts: number;
    scheduledPosts: number;
  }>;
  getRevenueData(userId: string): Promise<Array<{ month: string; revenue: number }>>;
  getProductPerformance(userId: string): Promise<Array<{ name: string; sales: number; revenue: number }>>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    // Initialize database on startup
    initializeDatabase().catch(console.error);
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      const [existingUser] = await db.select().from(users).where(eq(users.id, userData.id!));
      
      if (existingUser) {
        const [user] = await db
          .update(users)
          .set({ ...userData, updatedAt: new Date() })
          .where(eq(users.id, userData.id!))
          .returning();
        return user;
      } else {
        const [user] = await db.insert(users).values(userData).returning();
        return user;
      }
    } catch (error) {
      console.error('Error upserting user:', error);
      throw error;
    }
  }

  async updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId,
        stripeSubscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Asset operations
  async createAsset(asset: InsertAsset & { userId: string }): Promise<Asset> {
    const [newAsset] = await db.insert(assets).values(asset).returning();
    return newAsset;
  }

  async getAssets(userId: string): Promise<Asset[]> {
    return await db.select().from(assets).where(eq(assets.userId, userId)).orderBy(desc(assets.createdAt));
  }

  async getAsset(id: string, userId: string): Promise<Asset | undefined> {
    const [asset] = await db.select().from(assets).where(and(eq(assets.id, id), eq(assets.userId, userId)));
    return asset;
  }

  async updateAsset(id: string, asset: Partial<InsertAsset>, userId: string): Promise<Asset> {
    const [updatedAsset] = await db
      .update(assets)
      .set({ ...asset, updatedAt: new Date() })
      .where(and(eq(assets.id, id), eq(assets.userId, userId)))
      .returning();
    return updatedAsset;
  }

  async deleteAsset(id: string, userId: string): Promise<void> {
    await db.delete(assets).where(and(eq(assets.id, id), eq(assets.userId, userId)));
  }

  // Product operations
  async createProduct(product: InsertProduct & { userId: string }): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async getProducts(userId: string): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.userId, userId)).orderBy(desc(products.createdAt));
  }

  async getProduct(id: string, userId: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(and(eq(products.id, id), eq(products.userId, userId)));
    return product;
  }

  async updateProduct(id: string, product: Partial<InsertProduct>, userId: string): Promise<Product> {
    const [updatedProduct] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(and(eq(products.id, id), eq(products.userId, userId)))
      .returning();
    return updatedProduct;
  }

  async deleteProduct(id: string, userId: string): Promise<void> {
    await db.delete(products).where(and(eq(products.id, id), eq(products.userId, userId)));
  }

  // Campaign operations
  async createCampaign(campaign: InsertCampaign & { userId: string }): Promise<Campaign> {
    const [newCampaign] = await db.insert(campaigns).values(campaign).returning();
    return newCampaign;
  }

  async getCampaigns(userId: string): Promise<Campaign[]> {
    return await db.select().from(campaigns).where(eq(campaigns.userId, userId)).orderBy(desc(campaigns.createdAt));
  }

  async getCampaign(id: string, userId: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)));
    return campaign;
  }

  async updateCampaign(id: string, campaign: Partial<InsertCampaign>, userId: string): Promise<Campaign> {
    const [updatedCampaign] = await db
      .update(campaigns)
      .set({ ...campaign, updatedAt: new Date() })
      .where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)))
      .returning();
    return updatedCampaign;
  }

  async deleteCampaign(id: string, userId: string): Promise<void> {
    await db.delete(campaigns).where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)));
  }

  // Post operations
  async createPost(post: InsertPost & { userId: string }): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();
    return newPost;
  }

  async getPosts(userId: string): Promise<Post[]> {
    return await db.select().from(posts).where(eq(posts.userId, userId)).orderBy(desc(posts.createdAt));
  }

  async getPost(id: string, userId: string): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(and(eq(posts.id, id), eq(posts.userId, userId)));
    return post;
  }

  async updatePost(id: string, post: Partial<InsertPost>, userId: string): Promise<Post> {
    const [updatedPost] = await db
      .update(posts)
      .set({ ...post, updatedAt: new Date() })
      .where(and(eq(posts.id, id), eq(posts.userId, userId)))
      .returning();
    return updatedPost;
  }

  async deletePost(id: string, userId: string): Promise<void> {
    await db.delete(posts).where(and(eq(posts.id, id), eq(posts.userId, userId)));
  }

  async getScheduledPosts(): Promise<Post[]> {
    const now = new Date();
    return await db
      .select()
      .from(posts)
      .where(and(
        eq(posts.status, "scheduled"),
        sql`${posts.scheduledAt} <= ${now.getTime()}`
      ));
  }

  // Account operations
  async createAccount(account: InsertAccount & { userId: string }): Promise<Account> {
    const [newAccount] = await db.insert(accounts).values(account).returning();
    return newAccount;
  }

  async getAccounts(userId: string): Promise<Account[]> {
    return await db.select().from(accounts).where(eq(accounts.userId, userId)).orderBy(desc(accounts.createdAt));
  }

  async getAccount(id: string, userId: string): Promise<Account | undefined> {
    const [account] = await db.select().from(accounts).where(and(eq(accounts.id, id), eq(accounts.userId, userId)));
    return account;
  }

  async updateAccount(id: string, account: Partial<InsertAccount>, userId: string): Promise<Account> {
    const [updatedAccount] = await db
      .update(accounts)
      .set({ ...account, updatedAt: new Date() })
      .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
      .returning();
    return updatedAccount;
  }

  async deleteAccount(id: string, userId: string): Promise<void> {
    await db.delete(accounts).where(and(eq(accounts.id, id), eq(accounts.userId, userId)));
  }

  // Scheduler operations
  async getAllScheduledPosts(): Promise<Post[]> {
    return await db.select().from(posts).where(eq(posts.status, 'scheduled'));
  }

  // Order operations
  async createOrder(order: InsertOrder & { userId: string }): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  // Smart Link operations
  async createSmartLink(link: InsertSmartLink & { userId: string }): Promise<SmartLink> {
    // Generate short code for easier sharing
    const shortCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const [newLink] = await db.insert(smartLinks).values({
      ...link,
      shortCode,
    }).returning();
    return newLink;
  }

  async getSmartLinks(userId: string): Promise<SmartLink[]> {
    return await db.select().from(smartLinks).where(eq(smartLinks.userId, userId)).orderBy(desc(smartLinks.createdAt));
  }

  async getSmartLinkById(id: string): Promise<SmartLink | undefined> {
    const [link] = await db.select().from(smartLinks).where(eq(smartLinks.id, id));
    return link;
  }

  async getSmartLinkByShortCode(shortCode: string): Promise<SmartLink | undefined> {
    const [link] = await db.select().from(smartLinks).where(eq(smartLinks.shortCode, shortCode));
    return link;
  }

  async getSmartLink(id: string, userId: string): Promise<SmartLink | undefined> {
    const [link] = await db.select().from(smartLinks).where(and(eq(smartLinks.id, id), eq(smartLinks.userId, userId)));
    return link;
  }

  async getLinkAnalytics(id: string, userId: string): Promise<any> {
    // Get link clicks for this specific link
    const clicks = await db.select().from(linkClicks).where(and(eq(linkClicks.linkId, id), eq(linkClicks.userId, userId)));
    
    // Calculate analytics
    const totalClicks = clicks.length;
    const uniqueIPs = new Set(clicks.map(c => c.ipAddress)).size;
    const topSources = Object.entries(
      clicks.reduce((acc: Record<string, number>, click) => {
        const source = click.referer || 'Direct';
        acc[source] = (acc[source] || 0) + 1;
        return acc;
      }, {})
    ).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return {
      totalClicks,
      uniqueClicks: uniqueIPs,
      clicksToday: clicks.filter(c => {
        const today = new Date();
        const clickDate = new Date(c.timestamp);
        return clickDate.toDateString() === today.toDateString();
      }).length,
      topSources: topSources.map(([source, clicks]) => ({ source, clicks })),
      clicksByHour: this.getClicksByHour(clicks),
    };
  }

  private getClicksByHour(clicks: LinkClick[]): Array<{ hour: number; clicks: number }> {
    const hourly = Array.from({ length: 24 }, (_, i) => ({ hour: i, clicks: 0 }));
    
    clicks.forEach(click => {
      const hour = new Date(click.timestamp).getHours();
      hourly[hour].clicks++;
    });
    
    return hourly;
  }

  async recordLinkClick(click: InsertLinkClick & { userId: string }): Promise<void> {
    await db.insert(linkClicks).values(click);
    
    // Increment click count on the smart link
    await db
      .update(smartLinks)
      .set({ 
        clicks: sql`${smartLinks.clicks} + 1`,
        updatedAt: new Date()
      })
      .where(eq(smartLinks.id, click.linkId));
  }

  // Legacy Link operations
  async createLink(link: InsertLink & { userId: string }): Promise<Link> {
    const [newLink] = await db.insert(links).values(link).returning();
    return newLink;
  }

  async getLinks(userId: string): Promise<Link[]> {
    return await db.select().from(links).where(eq(links.userId, userId)).orderBy(desc(links.createdAt));
  }

  async getLink(id: string, userId: string): Promise<Link | undefined> {
    const [link] = await db.select().from(links).where(and(eq(links.id, id), eq(links.userId, userId)));
    return link;
  }

  async getLinkByShortCode(shortCode: string): Promise<Link | undefined> {
    const [link] = await db.select().from(links).where(eq(links.shortCode, shortCode));
    return link;
  }

  async incrementLinkClicks(id: string): Promise<void> {
    await db
      .update(links)
      .set({ 
        clicks: sql`${links.clicks} + 1`,
        updatedAt: new Date()
      })
      .where(eq(links.id, id));
  }

  // Metric operations
  async createMetric(metric: InsertMetric & { userId: string }): Promise<Metric> {
    const [newMetric] = await db.insert(metrics).values(metric).returning();
    return newMetric;
  }

  async getMetrics(userId: string, filters?: { entityType?: string; entityId?: string; platform?: string }): Promise<Metric[]> {
    let whereConditions = [eq(metrics.userId, userId)];
    
    if (filters?.entityType) {
      whereConditions.push(eq(metrics.entityType, filters.entityType));
    }
    if (filters?.entityId) {
      whereConditions.push(eq(metrics.entityId, filters.entityId));
    }
    if (filters?.platform) {
      whereConditions.push(eq(metrics.platform, filters.platform));
    }
    
    return await db.select().from(metrics).where(and(...whereConditions)).orderBy(desc(metrics.timestamp));
  }

  // Order operations
  async createOrder(order: InsertOrder & { userId: string }): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async getOrders(userId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  }

  async getOrder(id: string, userId: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.userId, userId)));
    return order;
  }

  async updateOrder(id: string, order: Partial<InsertOrder>, userId: string): Promise<Order> {
    const [updatedOrder] = await db
      .update(orders)
      .set({ ...order, updatedAt: new Date() })
      .where(and(eq(orders.id, id), eq(orders.userId, userId)))
      .returning();
    return updatedOrder;
  }

  // Customer operations
  async createCustomer(customer: InsertCustomer & { userId: string }): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async getCustomers(userId: string): Promise<Customer[]> {
    return await db.select().from(customers).where(eq(customers.userId, userId)).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string, userId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.id, id), eq(customers.userId, userId)));
    return customer;
  }

  async getCustomerByEmail(email: string, userId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.email, email), eq(customers.userId, userId)));
    return customer;
  }

  async updateCustomer(id: string, customer: Partial<InsertCustomer>, userId: string): Promise<Customer> {
    const [updatedCustomer] = await db
      .update(customers)
      .set({ ...customer, updatedAt: new Date() })
      .where(and(eq(customers.id, id), eq(customers.userId, userId)))
      .returning();
    return updatedCustomer;
  }

  // Job operations
  async createJob(job: InsertJob & { userId: string }): Promise<Job> {
    const [newJob] = await db.insert(jobs).values(job).returning();
    return newJob;
  }

  async getJobs(userId: string): Promise<Job[]> {
    return await db.select().from(jobs).where(eq(jobs.userId, userId)).orderBy(desc(jobs.createdAt));
  }

  async getJob(id: string, userId: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(and(eq(jobs.id, id), eq(jobs.userId, userId)));
    return job;
  }

  async updateJob(id: string, job: Partial<InsertJob>, userId: string): Promise<Job> {
    const [updatedJob] = await db
      .update(jobs)
      .set({ ...job, updatedAt: new Date() })
      .where(and(eq(jobs.id, id), eq(jobs.userId, userId)))
      .returning();
    return updatedJob;
  }

  async deleteJob(id: string, userId: string): Promise<void> {
    await db.delete(jobs).where(and(eq(jobs.id, id), eq(jobs.userId, userId)));
  }

  async getJobsToRun(): Promise<Job[]> {
    const now = new Date();
    return await db
      .select()
      .from(jobs)
      .where(and(
        eq(jobs.status, "active"),
        sql`${jobs.nextRunAt} <= ${now.getTime()}`
      ));
  }

  // Analytics operations
  async getDashboardStats(userId: string): Promise<{
    totalRevenue: string;
    activeProducts: number;
    totalCustomers: number;
    activeCampaigns: number;
    totalAssets: number;
    connectedAccounts: number;
    scheduledPosts: number;
  }> {
    const [revenueResult] = await db
      .select({ total: sql<number>`COALESCE(SUM(${orders.amount}), 0)` })
      .from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.status, "paid")));

    const [productResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(products)
      .where(and(eq(products.userId, userId), eq(products.status, "active")));

    const [customerResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(customers)
      .where(eq(customers.userId, userId));

    const [campaignResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(campaigns)
      .where(and(eq(campaigns.userId, userId), eq(campaigns.status, "active")));

    const [assetResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(assets)
      .where(eq(assets.userId, userId));

    const [accountResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.isActive, true)));

    const [postResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(posts)
      .where(and(eq(posts.userId, userId), eq(posts.status, "scheduled")));

    return {
      totalRevenue: (revenueResult?.total || 0).toString(),
      activeProducts: productResult?.count || 0,
      totalCustomers: customerResult?.count || 0,
      activeCampaigns: campaignResult?.count || 0,
      totalAssets: assetResult?.count || 0,
      connectedAccounts: accountResult?.count || 0,
      scheduledPosts: postResult?.count || 0,
    };
  }

  async getRevenueData(userId: string): Promise<Array<{ month: string; revenue: number }>> {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = new Date();
    const data = [];

    for (let i = 11; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const nextDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 1);
      
      const [result] = await db
        .select({ total: sql<number>`COALESCE(SUM(${orders.amount}), 0)` })
        .from(orders)
        .where(and(
          eq(orders.userId, userId),
          eq(orders.status, "paid"),
          sql`${orders.createdAt} >= ${date.getTime()}`,
          sql`${orders.createdAt} < ${nextDate.getTime()}`
        ));

      data.push({
        month: months[date.getMonth()],
        revenue: result?.total || 0,
      });
    }

    return data;
  }

  async getProductPerformance(userId: string): Promise<Array<{ name: string; sales: number; revenue: number }>> {
    return await db
      .select({
        name: products.name,
        sales: sql<number>`COALESCE(COUNT(${orders.id}), 0)`,
        revenue: sql<number>`COALESCE(SUM(${orders.amount}), 0)`,
      })
      .from(products)
      .leftJoin(orders, and(eq(orders.productId, products.id), eq(orders.status, "paid")))
      .where(eq(products.userId, userId))
      .groupBy(products.id, products.name);
  }
}

export const storage = new DatabaseStorage();