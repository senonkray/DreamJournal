# Overview

This is a mobile-first web application for bar and staff management, specifically designed for Russian bars. The application enables bartenders and managers to handle cocktail recipes (техкарты), inventory management, stop-lists, schedules, and staff oversight. Built with React/TypeScript frontend and Express.js backend, it uses PostgreSQL with Drizzle ORM for data persistence and includes PWA capabilities for mobile usage.

## Recent Changes (August 2025)
- **Authentication System**: Simplified to PIN-only authentication (removed username field)
- **Database Setup**: Created PostgreSQL schema with venues, users, products, recipes, and inventory
- **Product Management**: Real-time inventory tracking with availability toggles and stock movements
- **Manager Features**: Full CRUD functionality for products, recipes, and schedule management
- **Role-Based Access**: Standardized role names (bartender/manager) with proper permissions
- **Calendar System**: Bar managers can schedule work/off days, bartenders can request days off
- **Mobile UI**: Fixed all TypeScript errors and optimized mobile-first responsive design
- **PWA Ready**: Service worker configured for offline capabilities
- **Test Users**: PIN-only login - Bartender: 1234 | Manager: 5678 | Admin: 9999

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development/build tooling
- **UI Library**: Radix UI components with shadcn/ui design system and Tailwind CSS for styling
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Authentication**: Custom hook-based auth system with PIN-based login
- **PWA Support**: Service worker implementation with offline caching capabilities
- **Mobile-First Design**: Responsive design optimized for smartphone screens with Material Icons

## Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Database ORM**: Drizzle ORM for type-safe database operations
- **API Design**: RESTful API with structured route handling
- **Development Tools**: Vite middleware integration for hot reloading in development
- **Authentication**: bcrypt for PIN hashing and session management

## Data Storage
- **Primary Database**: PostgreSQL via Neon serverless with connection pooling
- **Schema Design**: Multi-tenant architecture supporting multiple venues
- **Key Entities**: 
  - Users (bartenders/managers with role-based access)
  - Venues (bar locations)
  - Recipes with categorization and venue-specific availability
  - Products with inventory tracking per venue
  - Schedules and notifications
- **Migrations**: Drizzle-kit for database schema management

## Authentication & Authorization
- **Authentication Method**: PIN-based system (4-digit codes) instead of traditional passwords
- **Role-Based Access**: Two roles - bartender (view/operate) and manager (full CRUD operations)
- **Session Management**: localStorage-based session persistence
- **Security**: bcrypt for PIN hashing with salt rounds

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM with PostgreSQL adapter
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Comprehensive UI component library for accessible interfaces
- **bcrypt**: Password/PIN hashing for authentication
- **wouter**: Lightweight routing library for React

### Development & Build Tools
- **vite**: Frontend build tool and development server
- **tsx**: TypeScript execution for server-side development
- **esbuild**: JavaScript bundler for production builds
- **tailwindcss**: Utility-first CSS framework
- **typescript**: Static type checking

### Optional Integrations
- **@google-cloud/storage**: Cloud storage service (configured but usage not evident in current implementation)
- **@uppy/\***: File upload components for potential image/document handling
- **@replit/\***: Replit-specific development tools and error handling

### UI Enhancement Libraries
- **class-variance-authority**: Utility for creating variant-based component APIs
- **clsx & tailwind-merge**: CSS class manipulation and merging
- **lucide-react**: Icon library for modern UI elements
- **vaul**: Drawer component library for mobile interfaces