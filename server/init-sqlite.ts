import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { db, sqlite } from './sqlite-db';
import fs from 'fs';
import path from 'path';

export async function initializeDatabase() {
  // Ensure data directory exists
  const dataDir = path.resolve('./data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Create tables manually since we don't have migrations yet
  try {
    // Create all tables
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE,
        first_name TEXT,
        last_name TEXT,
        profile_image_url TEXT,
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT,
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expire INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions(expire);

      CREATE TABLE IF NOT EXISTS assets (
        id TEXT PRIMARY KEY,
        type TEXT CHECK(type IN ('video', 'image')) NOT NULL,
        storage_path TEXT NOT NULL,
        title TEXT NOT NULL,
        caption TEXT,
        cta_text TEXT,
        cta_url TEXT,
        file_size INTEGER,
        duration INTEGER,
        thumbnail_path TEXT,
        format TEXT,
        resolution TEXT,
        status TEXT CHECK(status IN ('uploading', 'processing', 'ready', 'failed')) DEFAULT 'uploading',
        tags TEXT,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        status TEXT CHECK(status IN ('active', 'draft', 'inactive')) DEFAULT 'draft',
        image_url TEXT,
        category TEXT,
        features TEXT,
        product_url TEXT,
        inventory INTEGER DEFAULT 0,
        currency TEXT DEFAULT 'USD',
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        type TEXT CHECK(type IN ('email', 'social', 'paid', 'content')) NOT NULL,
        status TEXT CHECK(status IN ('active', 'paused', 'completed', 'draft')) DEFAULT 'draft',
        budget REAL,
        spent REAL DEFAULT 0,
        impressions INTEGER DEFAULT 0,
        clicks INTEGER DEFAULT 0,
        conversions INTEGER DEFAULT 0,
        start_date INTEGER,
        end_date INTEGER,
        meta_ad_campaign_id TEXT,
        tiktok_ad_campaign_id TEXT,
        youtube_ad_campaign_id TEXT,
        ad_budget_daily REAL,
        auto_scale_enabled INTEGER DEFAULT 0,
        target_cpa REAL,
        target_roas REAL,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        platform TEXT CHECK(platform IN ('instagram', 'tiktok', 'youtube', 'reddit', 'facebook', 'twitter')) NOT NULL,
        account_id TEXT NOT NULL,
        account_name TEXT NOT NULL,
        access_token TEXT,
        refresh_token TEXT,
        token_expires_at INTEGER,
        is_active INTEGER DEFAULT 1,
        ig_business_id TEXT,
        meta_page_id TEXT,
        tiktok_advertiser_id TEXT,
        yt_channel_id TEXT,
        reddit_username TEXT,
        meta_ad_account_id TEXT,
        meta_pixel_id TEXT,
        google_ads_customer_id TEXT,
        last_sync_at INTEGER,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        asset_id TEXT REFERENCES assets(id),
        account_id TEXT NOT NULL REFERENCES accounts(id),
        campaign_id TEXT REFERENCES campaigns(id),
        platform_post_id TEXT,
        scheduled_at INTEGER,
        published_at INTEGER,
        status TEXT CHECK(status IN ('draft', 'scheduled', 'published', 'failed')) DEFAULT 'draft',
        hashtags TEXT,
        smart_link_id TEXT REFERENCES links(id),
        engagement TEXT,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS smart_links (
        id TEXT PRIMARY KEY,
        original_url TEXT NOT NULL,
        smart_url TEXT NOT NULL,
        short_code TEXT UNIQUE,
        campaign TEXT NOT NULL,
        source TEXT NOT NULL,
        medium TEXT NOT NULL,
        content TEXT,
        term TEXT,
        clicks INTEGER DEFAULT 0,
        conversions INTEGER DEFAULT 0,
        revenue REAL DEFAULT 0,
        analytics TEXT,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS link_clicks (
        id TEXT PRIMARY KEY,
        link_id TEXT NOT NULL REFERENCES smart_links(id) ON DELETE CASCADE,
        user_agent TEXT,
        referer TEXT,
        ip_address TEXT,
        country TEXT,
        city TEXT,
        timestamp INTEGER,
        user_id TEXT NOT NULL REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS links (
        id TEXT PRIMARY KEY,
        short_code TEXT UNIQUE NOT NULL,
        original_url TEXT NOT NULL,
        smart_url TEXT NOT NULL,
        asset_id TEXT REFERENCES assets(id),
        campaign_id TEXT REFERENCES campaigns(id),
        clicks INTEGER DEFAULT 0,
        unique_clicks INTEGER DEFAULT 0,
        utm_source TEXT,
        utm_medium TEXT,
        utm_campaign TEXT,
        utm_content TEXT,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS metrics (
        id TEXT PRIMARY KEY,
        entity_type TEXT CHECK(entity_type IN ('post', 'campaign', 'asset', 'account')) NOT NULL,
        entity_id TEXT NOT NULL,
        platform TEXT,
        metric_type TEXT NOT NULL,
        value REAL NOT NULL,
        timestamp INTEGER NOT NULL,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id),
        customer_id TEXT REFERENCES customers(id),
        amount REAL NOT NULL,
        quantity INTEGER DEFAULT 1,
        currency TEXT DEFAULT 'USD',
        stripe_payment_intent_id TEXT,
        stripe_session_id TEXT,
        status TEXT CHECK(status IN ('pending', 'paid', 'failed', 'refunded', 'shipped')) DEFAULT 'pending',
        shipping_status TEXT CHECK(shipping_status IN ('pending', 'shipped', 'delivered', 'returned')),
        tracking_url TEXT,
        shippo_label_id TEXT,
        smart_link_id TEXT REFERENCES links(id),
        last_clicked_post_id TEXT REFERENCES posts(id),
        customer_email TEXT,
        customer_name TEXT,
        shipping_address TEXT,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        first_name TEXT,
        last_name TEXT,
        phone TEXT,
        company TEXT,
        status TEXT CHECK(status IN ('active', 'inactive', 'prospect')) DEFAULT 'prospect',
        total_spent REAL DEFAULT 0,
        order_count INTEGER DEFAULT 0,
        last_purchase_at INTEGER,
        acquisition_source TEXT,
        acquisition_post_id TEXT REFERENCES posts(id),
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        type TEXT CHECK(type IN ('scheduled_post', 'metric_sync', 'auto_scale', 'webhook_process')) NOT NULL,
        status TEXT CHECK(status IN ('active', 'paused', 'completed', 'failed')) DEFAULT 'active',
        cron_expression TEXT,
        scheduled_at INTEGER,
        last_run_at INTEGER,
        next_run_at INTEGER,
        duration INTEGER,
        payload TEXT,
        retry_count INTEGER DEFAULT 0,
        max_retries INTEGER DEFAULT 3,
        user_id TEXT NOT NULL REFERENCES users(id),
        created_at INTEGER,
        updated_at INTEGER
      );
    `);

    console.log('SQLite database initialized successfully');
  } catch (error) {
    console.error('Error initializing SQLite database:', error);
    throw error;
  }
}