# Campaign Autopilot

## Overview

Campaign Autopilot is a comprehensive full-stack marketing dashboard platform built with React, Express, and PostgreSQL. The application provides product management, customer tracking, campaign management, revenue analytics, and integrated Stripe payment processing. It features a modern UI built with shadcn/ui components and includes authentication via Replit's OIDC system.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React 18** with TypeScript for the user interface
- **Vite** as the build tool and development server
- **Wouter** for client-side routing instead of React Router
- **TanStack Query** for server state management and API caching
- **shadcn/ui** component library built on Radix UI primitives
- **Tailwind CSS** for styling with CSS custom properties for theming
- **React Hook Form** with Zod for form validation

### Backend Architecture
- **Express.js** server with TypeScript
- **RESTful API** design with route-based organization
- **Session-based authentication** using express-session with PostgreSQL session store
- **Middleware chain** for request logging, JSON parsing, and error handling
- **Business logic separation** through a storage layer abstraction

### Data Storage
- **PostgreSQL** database with Neon serverless connection
- **Drizzle ORM** for database operations and schema management
- **Schema-first approach** with shared types between frontend and backend
- **Migration system** using Drizzle Kit for database versioning

### Authentication System
- **Replit OIDC integration** for user authentication
- **OpenID Connect** with passport.js strategy
- **Session management** with PostgreSQL-backed session store
- **User profile synchronization** with automatic user creation/updates

### External Integrations
- **Stripe Payment Processing** with React Stripe.js components
- **Checkout flow** with embedded payment elements
- **Subscription management** with customer and subscription ID tracking

### Core Data Models
- **Users**: Profile management with Stripe integration
- **Products**: Catalog management with pricing and status
- **Customers**: CRM functionality with contact tracking
- **Campaigns**: Marketing campaign management with budgets and metrics
- **Jobs**: Background task management and automation
- **Sales**: Revenue tracking and analytics

### API Structure
- **Authentication routes**: User session management
- **CRUD operations**: Full resource management for all entities
- **Dashboard analytics**: Revenue metrics and performance stats
- **Payment processing**: Stripe integration endpoints
- **Job management**: Campaign automation and task scheduling

## External Dependencies

- **Neon Database**: Serverless PostgreSQL hosting
- **Replit OIDC**: Authentication provider
- **Stripe**: Payment processing and subscription management
- **shadcn/ui**: Component library and design system
- **Radix UI**: Accessible component primitives
- **Google Fonts**: Typography (Inter, DM Sans, Geist Mono, Architects Daughter)
- **Recharts**: Data visualization for analytics dashboards