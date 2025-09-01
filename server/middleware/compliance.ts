import { Request, Response, NextFunction } from 'express';

// Rate limiting store
const requestCounts = new Map<string, { count: number; resetTime: number }>();

// Rate limiting middleware
export function rateLimiter(maxRequests: number = 100, windowMinutes: number = 15) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = windowMinutes * 60 * 1000;
    
    const clientData = requestCounts.get(clientId);
    
    if (!clientData || now > clientData.resetTime) {
      // New window or expired window
      requestCounts.set(clientId, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
    } else if (clientData.count < maxRequests) {
      // Within limits
      clientData.count++;
      next();
    } else {
      // Rate limit exceeded
      res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Try again in ${Math.ceil((clientData.resetTime - now) / 1000 / 60)} minutes.`,
        retryAfter: Math.ceil((clientData.resetTime - now) / 1000)
      });
    }
  };
}

// API logging middleware
export function apiLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const originalSend = res.send;
  
  res.send = function(body) {
    const duration = Date.now() - start;
    const logData = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      statusCode: res.statusCode,
      duration,
      contentLength: body?.length || 0
    };
    
    // Log to console (in production, you'd send this to a logging service)
    if (req.path.startsWith('/api')) {
      console.log('[API]', JSON.stringify(logData));
    }
    
    return originalSend.call(this, body);
  };
  
  next();
}

// Error handling middleware
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  // Log the error
  console.error('[ERROR]', {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    ip: req.ip,
    error: err.message,
    stack: err.stack,
    body: req.body
  });
  
  // Don't expose stack traces in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  res.status(status).json({
    error: isDevelopment ? err.name || 'Error' : 'Internal Server Error',
    message: isDevelopment ? message : 'Something went wrong',
    ...(isDevelopment && { stack: err.stack })
  });
}

// Social media platform compliance rules
export const PLATFORM_LIMITS = {
  instagram: {
    maxPostsPerHour: 5,
    maxHashtags: 30,
    maxCaptionLength: 2200
  },
  tiktok: {
    maxPostsPerHour: 3,
    maxCaptionLength: 2200,
    maxVideoSizeMB: 287
  },
  youtube: {
    maxUploadsPerDay: 100,
    maxTitleLength: 100,
    maxDescriptionLength: 5000
  },
  facebook: {
    maxPostsPerHour: 25,
    maxLinkPostsPerHour: 5
  }
};

// Validate post content against platform rules
export function validatePostContent(platform: string, content: any) {
  const rules = PLATFORM_LIMITS[platform as keyof typeof PLATFORM_LIMITS];
  if (!rules) return { valid: true };
  
  const errors: string[] = [];
  
  switch (platform) {
    case 'instagram':
      const igRules = rules as typeof PLATFORM_LIMITS.instagram;
      if (content.caption && content.caption.length > igRules.maxCaptionLength) {
        errors.push(`Caption too long. Max ${igRules.maxCaptionLength} characters.`);
      }
      if (content.hashtags && content.hashtags.length > igRules.maxHashtags) {
        errors.push(`Too many hashtags. Max ${igRules.maxHashtags} allowed.`);
      }
      break;
      
    case 'tiktok':
      const ttRules = rules as typeof PLATFORM_LIMITS.tiktok;
      if (content.caption && content.caption.length > ttRules.maxCaptionLength) {
        errors.push(`Caption too long. Max ${ttRules.maxCaptionLength} characters.`);
      }
      break;
      
    case 'youtube':
      const ytRules = rules as typeof PLATFORM_LIMITS.youtube;
      if (content.title && content.title.length > ytRules.maxTitleLength) {
        errors.push(`Title too long. Max ${ytRules.maxTitleLength} characters.`);
      }
      if (content.description && content.description.length > ytRules.maxDescriptionLength) {
        errors.push(`Description too long. Max ${ytRules.maxDescriptionLength} characters.`);
      }
      break;
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}