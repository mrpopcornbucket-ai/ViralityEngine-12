import {
  users,
  products,
  customers,
  campaigns,
  jobs,
  sales,
  socialMediaAccounts,
  videoContent,
  socialMediaPosts,
  type User,
  type UpsertUser,
  type Product,
  type InsertProduct,
  type Customer,
  type InsertCustomer,
  type Campaign,
  type InsertCampaign,
  type Job,
  type InsertJob,
  type Sale,
  type InsertSale,
  type SocialMediaAccount,
  type InsertSocialMediaAccount,
  type VideoContent,
  type InsertVideoContent,
  type SocialMediaPost,
  type InsertSocialMediaPost,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, sum, count } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User>;
  
  // Product operations
  getProducts(userId: string): Promise<Product[]>;
  getProduct(id: string, userId: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct & { userId: string }): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>, userId: string): Promise<Product>;
  deleteProduct(id: string, userId: string): Promise<void>;
  
  // Customer operations
  getCustomers(userId: string): Promise<Customer[]>;
  getCustomer(id: string, userId: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer & { userId: string }): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>, userId: string): Promise<Customer>;
  deleteCustomer(id: string, userId: string): Promise<void>;
  
  // Campaign operations
  getCampaigns(userId: string): Promise<Campaign[]>;
  getCampaign(id: string, userId: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign & { userId: string }): Promise<Campaign>;
  updateCampaign(id: string, campaign: Partial<InsertCampaign>, userId: string): Promise<Campaign>;
  deleteCampaign(id: string, userId: string): Promise<void>;
  
  // Job operations
  getJobs(userId: string): Promise<Job[]>;
  getJob(id: string, userId: string): Promise<Job | undefined>;
  createJob(job: InsertJob & { userId: string }): Promise<Job>;
  updateJob(id: string, job: Partial<InsertJob>, userId: string): Promise<Job>;
  deleteJob(id: string, userId: string): Promise<void>;
  
  // Sales operations
  getSales(userId: string): Promise<Sale[]>;
  createSale(sale: InsertSale & { userId: string }): Promise<Sale>;
  
  // Analytics operations
  getDashboardStats(userId: string): Promise<{
    totalRevenue: string;
    activeProducts: number;
    totalCustomers: number;
    conversionRate: string;
  }>;
  getRevenueData(userId: string): Promise<{ month: string; revenue: number }[]>;
  getProductPerformance(userId: string): Promise<{ name: string; sales: number }[]>;
  
  // Social Media Account operations
  getSocialMediaAccounts(userId: string): Promise<SocialMediaAccount[]>;
  getSocialMediaAccount(id: string, userId: string): Promise<SocialMediaAccount | undefined>;
  createSocialMediaAccount(account: InsertSocialMediaAccount & { userId: string }): Promise<SocialMediaAccount>;
  updateSocialMediaAccount(id: string, account: Partial<InsertSocialMediaAccount>, userId: string): Promise<SocialMediaAccount>;
  deleteSocialMediaAccount(id: string, userId: string): Promise<void>;
  
  // Video Content operations
  getVideoContent(userId: string): Promise<VideoContent[]>;
  getVideoContentById(id: string, userId: string): Promise<VideoContent | undefined>;
  createVideoContent(video: InsertVideoContent & { userId: string }): Promise<VideoContent>;
  updateVideoContent(id: string, video: Partial<InsertVideoContent>, userId: string): Promise<VideoContent>;
  deleteVideoContent(id: string, userId: string): Promise<void>;
  
  // Social Media Posts operations
  getSocialMediaPosts(userId: string): Promise<SocialMediaPost[]>;
  getSocialMediaPost(id: string, userId: string): Promise<SocialMediaPost | undefined>;
  createSocialMediaPost(post: InsertSocialMediaPost & { userId: string }): Promise<SocialMediaPost>;
  updateSocialMediaPost(id: string, post: Partial<InsertSocialMediaPost>, userId: string): Promise<SocialMediaPost>;
  deleteSocialMediaPost(id: string, userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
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

  // Product operations
  async getProducts(userId: string): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.userId, userId)).orderBy(desc(products.createdAt));
  }

  async getProduct(id: string, userId: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(and(eq(products.id, id), eq(products.userId, userId)));
    return product;
  }

  async createProduct(product: InsertProduct & { userId: string }): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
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

  // Customer operations
  async getCustomers(userId: string): Promise<Customer[]> {
    return await db.select().from(customers).where(eq(customers.userId, userId)).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string, userId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.id, id), eq(customers.userId, userId)));
    return customer;
  }

  async createCustomer(customer: InsertCustomer & { userId: string }): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: string, customer: Partial<InsertCustomer>, userId: string): Promise<Customer> {
    const [updatedCustomer] = await db
      .update(customers)
      .set({ ...customer, updatedAt: new Date() })
      .where(and(eq(customers.id, id), eq(customers.userId, userId)))
      .returning();
    return updatedCustomer;
  }

  async deleteCustomer(id: string, userId: string): Promise<void> {
    await db.delete(customers).where(and(eq(customers.id, id), eq(customers.userId, userId)));
  }

  // Campaign operations
  async getCampaigns(userId: string): Promise<Campaign[]> {
    return await db.select().from(campaigns).where(eq(campaigns.userId, userId)).orderBy(desc(campaigns.createdAt));
  }

  async getCampaign(id: string, userId: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)));
    return campaign;
  }

  async createCampaign(campaign: InsertCampaign & { userId: string }): Promise<Campaign> {
    const [newCampaign] = await db.insert(campaigns).values(campaign).returning();
    return newCampaign;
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

  // Job operations
  async getJobs(userId: string): Promise<Job[]> {
    return await db.select().from(jobs).where(eq(jobs.userId, userId)).orderBy(desc(jobs.lastRun));
  }

  async getJob(id: string, userId: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(and(eq(jobs.id, id), eq(jobs.userId, userId)));
    return job;
  }

  async createJob(job: InsertJob & { userId: string }): Promise<Job> {
    const [newJob] = await db.insert(jobs).values(job).returning();
    return newJob;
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

  // Sales operations
  async getSales(userId: string): Promise<Sale[]> {
    return await db.select().from(sales).where(eq(sales.userId, userId)).orderBy(desc(sales.createdAt));
  }

  async createSale(sale: InsertSale & { userId: string }): Promise<Sale> {
    const [newSale] = await db.insert(sales).values(sale).returning();
    return newSale;
  }

  // Analytics operations
  async getDashboardStats(userId: string): Promise<{
    totalRevenue: string;
    activeProducts: number;
    totalCustomers: number;
    conversionRate: string;
  }> {
    const [revenueResult] = await db
      .select({ total: sum(sales.amount) })
      .from(sales)
      .where(eq(sales.userId, userId));

    const [productsResult] = await db
      .select({ count: count() })
      .from(products)
      .where(and(eq(products.userId, userId), eq(products.status, "active")));

    const [customersResult] = await db
      .select({ count: count() })
      .from(customers)
      .where(eq(customers.userId, userId));

    // Mock conversion rate calculation
    const conversionRate = "3.2";

    return {
      totalRevenue: revenueResult.total || "0",
      activeProducts: productsResult.count || 0,
      totalCustomers: customersResult.count || 0,
      conversionRate,
    };
  }

  async getRevenueData(userId: string): Promise<{ month: string; revenue: number }[]> {
    // This would typically use date functions to group by month
    // For now, returning sample structure
    return [
      { month: "Jan", revenue: 12000 },
      { month: "Feb", revenue: 15000 },
      { month: "Mar", revenue: 13000 },
      { month: "Apr", revenue: 18000 },
      { month: "May", revenue: 22000 },
      { month: "Jun", revenue: 24580 },
    ];
  }

  async getProductPerformance(userId: string): Promise<{ name: string; sales: number }[]> {
    const result = await db
      .select({
        name: products.name,
        sales: count(sales.id),
      })
      .from(products)
      .leftJoin(sales, eq(products.id, sales.productId))
      .where(eq(products.userId, userId))
      .groupBy(products.id, products.name);

    return result.map(r => ({ name: r.name, sales: r.sales }));
  }

  // Social Media Account operations
  async getSocialMediaAccounts(userId: string): Promise<SocialMediaAccount[]> {
    return await db.select().from(socialMediaAccounts).where(eq(socialMediaAccounts.userId, userId)).orderBy(desc(socialMediaAccounts.createdAt));
  }

  async getSocialMediaAccount(id: string, userId: string): Promise<SocialMediaAccount | undefined> {
    const [account] = await db.select().from(socialMediaAccounts).where(and(eq(socialMediaAccounts.id, id), eq(socialMediaAccounts.userId, userId)));
    return account;
  }

  async createSocialMediaAccount(account: InsertSocialMediaAccount & { userId: string }): Promise<SocialMediaAccount> {
    const [newAccount] = await db.insert(socialMediaAccounts).values(account).returning();
    return newAccount;
  }

  async updateSocialMediaAccount(id: string, account: Partial<InsertSocialMediaAccount>, userId: string): Promise<SocialMediaAccount> {
    const [updatedAccount] = await db
      .update(socialMediaAccounts)
      .set({ ...account, updatedAt: new Date() })
      .where(and(eq(socialMediaAccounts.id, id), eq(socialMediaAccounts.userId, userId)))
      .returning();
    return updatedAccount;
  }

  async deleteSocialMediaAccount(id: string, userId: string): Promise<void> {
    await db.delete(socialMediaAccounts).where(and(eq(socialMediaAccounts.id, id), eq(socialMediaAccounts.userId, userId)));
  }

  // Video Content operations
  async getVideoContent(userId: string): Promise<VideoContent[]> {
    return await db.select().from(videoContent).where(eq(videoContent.userId, userId)).orderBy(desc(videoContent.createdAt));
  }

  async getVideoContentById(id: string, userId: string): Promise<VideoContent | undefined> {
    const [video] = await db.select().from(videoContent).where(and(eq(videoContent.id, id), eq(videoContent.userId, userId)));
    return video;
  }

  async createVideoContent(video: InsertVideoContent & { userId: string }): Promise<VideoContent> {
    const [newVideo] = await db.insert(videoContent).values(video).returning();
    return newVideo;
  }

  async updateVideoContent(id: string, video: Partial<InsertVideoContent>, userId: string): Promise<VideoContent> {
    const [updatedVideo] = await db
      .update(videoContent)
      .set({ ...video, updatedAt: new Date() })
      .where(and(eq(videoContent.id, id), eq(videoContent.userId, userId)))
      .returning();
    return updatedVideo;
  }

  async deleteVideoContent(id: string, userId: string): Promise<void> {
    await db.delete(videoContent).where(and(eq(videoContent.id, id), eq(videoContent.userId, userId)));
  }

  // Social Media Posts operations
  async getSocialMediaPosts(userId: string): Promise<SocialMediaPost[]> {
    return await db.select().from(socialMediaPosts).where(eq(socialMediaPosts.userId, userId)).orderBy(desc(socialMediaPosts.createdAt));
  }

  async getSocialMediaPost(id: string, userId: string): Promise<SocialMediaPost | undefined> {
    const [post] = await db.select().from(socialMediaPosts).where(and(eq(socialMediaPosts.id, id), eq(socialMediaPosts.userId, userId)));
    return post;
  }

  async createSocialMediaPost(post: InsertSocialMediaPost & { userId: string }): Promise<SocialMediaPost> {
    const [newPost] = await db.insert(socialMediaPosts).values(post).returning();
    return newPost;
  }

  async updateSocialMediaPost(id: string, post: Partial<InsertSocialMediaPost>, userId: string): Promise<SocialMediaPost> {
    const [updatedPost] = await db
      .update(socialMediaPosts)
      .set({ ...post, updatedAt: new Date() })
      .where(and(eq(socialMediaPosts.id, id), eq(socialMediaPosts.userId, userId)))
      .returning();
    return updatedPost;
  }

  async deleteSocialMediaPost(id: string, userId: string): Promise<void> {
    await db.delete(socialMediaPosts).where(and(eq(socialMediaPosts.id, id), eq(socialMediaPosts.userId, userId)));
  }
}

export const storage = new DatabaseStorage();
