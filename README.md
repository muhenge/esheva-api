# Esheva API 🛍️

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10+-red.svg)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue.svg)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-blue.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)

A modern, scalable marketplace API built with NestJS, TypeScript, and PostgreSQL. Designed for e-commerce platforms supporting both individual sellers and business accounts.

## 📖 Table of Contents

- [Esheva API 🛍️](#esheva-api-️)
  - [📖 Table of Contents](#-table-of-contents)
  - [🚀 Features](#-features)
    - [Core Functionality](#core-functionality)
    - [Technical Features](#technical-features)
  - [📚 API Documentation](#-api-documentation)
    - [Interactive Documentation](#interactive-documentation)
    - [Quick API Reference](#quick-api-reference)
  - [⚡ Quick Start](#-quick-start)
    - [Using Docker (Recommended)](#using-docker-recommended)
    - [Local Development](#local-development)
  - [👥 Account Types](#-account-types)
    - [Individual Account (Personal Sellers)](#individual-account-personal-sellers)
    - [Shop Account (Businesses)](#shop-account-businesses)
  - [🔐 Authentication](#-authentication)
    - [Traditional Authentication](#traditional-authentication)
    - [OAuth Authentication](#oauth-authentication)
    - [API Security](#api-security)
  - [🛠️ Installation](#️-installation)
    - [Prerequisites](#prerequisites)
    - [Optional OAuth Configuration](#optional-oauth-configuration)
  - [🔧 Development](#-development)
    - [Available Scripts](#available-scripts)
    - [Docker Development](#docker-development)
  - [🚀 Production Deployment](#-production-deployment)
    - [Environment Setup](#environment-setup)
    - [Production Checklist](#production-checklist)
  - [🗄️ Database Management](#️-database-management)
    - [Migrations](#migrations)
    - [Database Schema](#database-schema)
  - [🧪 Testing](#-testing)
    - [Running Tests](#running-tests)
    - [API Testing](#api-testing)
    - [Example API Test](#example-api-test)
  - [📱 Mobile Integration](#-mobile-integration)
    - [Mobile SDKs](#mobile-sdks)
  - [🤝 Contributing](#-contributing)
    - [Development Workflow](#development-workflow)
    - [Code Standards](#code-standards)
  - [📄 License](#-license)
  - [🆘 Support](#-support)
    - [Documentation](#documentation)

## 🚀 Features

### Core Functionality
- **Dual Account System**: Individual sellers and business/shop accounts
- **Simplified Registration**: Minimal required fields for fast onboarding
- **Secure Authentication**: JWT-based auth with refresh tokens
- **OAuth Integration**: Google, Microsoft, and Apple Sign-In support
- **Product Management**: Full CRUD operations for marketplace listings
- **Image Handling**: Cloudinary integration for optimized image storage
- **Mobile-First API**: Optimized for mobile applications

### Technical Features
- **TypeScript**: Full type safety and modern JavaScript features
- **Database Migrations**: Version-controlled database schema changes
- **API Documentation**: Interactive Swagger/OpenAPI documentation
- **Docker Support**: Containerized development and deployment
- **Input Validation**: Comprehensive request validation with class-validator
- **Error Handling**: Structured error responses with proper HTTP status codes
- **Security**: Helmet.js, CORS, API key authentication

## 📚 API Documentation

### Interactive Documentation
- **Development**: [http://localhost:8090/api/docs](http://localhost:8090/api/docs)
- **Production**: [https://your-domain.com/api/docs](https://your-domain.com/api/docs)

### Quick API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/signup` | POST | Register new account (Individual/Shop) |
| `/api/auth/signin` | POST | Login with phone/password |
| `/api/auth/profile` | GET | Get user profile |
| `/api/auth/google` | GET | Google OAuth login |
| `/api/auth/microsoft` | GET | Microsoft OAuth login |
| `/api/auth/apple` | GET | Apple OAuth login |

## ⚡ Quick Start

### Using Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/muhenge/esheva-api.git
cd esheva-api

# Start development environment
./run.sh dev-start

# API will be available at http://localhost:8090
# Documentation at http://localhost:8090/api/docs
```

### Local Development

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Run migrations
npm run migration:run

# Start development server
npm run start:dev
```

## 👥 Account Types

### Individual Account (Personal Sellers)
Perfect for individuals selling personal items or small-scale operations.

**Required Fields (4):**
- `firstName` - Person's first name
- `lastName` - Person's last name
- `phoneNumber` - Contact phone number
- `password` - Account password

**Example Registration:**
```json
{
  "accountType": "INDIVIDUAL",
  "firstName": "John",
  "lastName": "Doe",
  "phoneNumber": "+250788123456",
  "password": "password123"
}
```

### Shop Account (Businesses)
Designed for businesses, boutiques, and commercial sellers.

**Required Fields (3):**
- `shopName` - Business/shop name
- `shopPhone` - Business phone number
- `password` - Account password

**Example Registration:**
```json
{
  "accountType": "SHOP",
  "shopName": "Fashion Boutique Rwanda",
  "shopPhone": "+250788123456",
  "password": "password123"
}
```

## 🔐 Authentication

### Traditional Authentication
- **Registration**: Phone-based account creation
- **Login**: Phone number and password
- **Security**: JWT tokens with HTTP-only cookies
- **Session Management**: Automatic token refresh

### OAuth Authentication
- **Google**: One-click Google account login
- **Microsoft**: Microsoft/Azure AD integration
- **Apple**: Sign in with Apple ID
- **Auto-linking**: Connects OAuth accounts to existing users

### API Security
All endpoints require an API key in the `x-api-key` header (except documentation).

## 🛠️ Installation

### Prerequisites
- **Node.js** 18+ ([Download](https://nodejs.org/))
- **PostgreSQL** 15+ ([Download](https://www.postgresql.org/download/))
- *epm*sl
`a    git clone https://github.com/muhenge/esheva-api.git
   cd esheva-api
3.`**CofureEnvinen**
 ```bah
cevxamplev
 ``

4.**DaabasSeup**
 ```ba
#Rmigrato
pumgrto*:rna
      Seeding the Database
# italda(pinl)
npued
 `

##⚙️Cigrat
To seed the database with initial data:
###bRequiasdEnvnro e`tVarbes

env
atabas Cofigur
DB_H-ST=olhos
DB_PORT=5432
DB_USERNAME=ptrs
DB_PSSWORD=yr_psswrd
DB_NAME=sh_i
DB_SSL=fe

hiJWs Configurarooj
JWT_SECRE`=y`ub_jw_neciea_kly
JWT_EXPIRATION_TIME=3600
JW#_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRATION_TIME=604800

# API Security
API_KEY=your_api_key

# Cloudinary (Image Storage)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### Optional OAuth Configuration

```env
# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:8090/api/auth/google/callback

# Microsoft OAuth
MICROSOFT_CLIENT_ID=your_microsoft_client_id
MICROSOFT_CLIENT_SECRET=your_microsoft_client_secret
MICROSOFT_CALLBACK_URL=http://localhost:8090/api/auth/microsoft/callback

# Apple OAuth
APPLE_CLIENT_ID=your_apple_client_id
APPLE_TEAM_ID=your_apple_team_id
APPLE_KEY_ID=your_apple_key_id
APPLE_PRIVATE_KEY_LOCATION=./apple-private-key.p8
APPLE_CALLBACK_URL=http://localhost:8090/api/auth/apple/callback
```

## 🔧 Development

### Available Scripts

```bash
# Development
npm run start:dev          # Start with hot reload
npm run start:debug        # Start with debugging

# Building
npm run build              # Build for production
npm run start:prod         # Start production build

# Database
npm run migration:generate # Generate new migration
npm run migration:run      # Run pending migrations
npm run migration:revert   # Revert last migration
npm run seed              # Seed database

# Code Quality
npm run lint              # Lint code
npm run format            # Format with Prettier
npm run test              # Run unit tests
npm run test:e2e          # Run e2e tests
```

### Docker Development

```bash
# Development environment
./run.sh dev              # Start dev containers
./run.sh dev-start        # Start + run migrations
./run.sh dev-down         # Stop dev containers

# Production environment
./run.sh build            # Build production image
./run.sh up               # Start production containers
./run.sh down             # Stop containers
./run.sh logs             # View logs

# Database operations
./run.sh migrate:run      # Run migrations
./run.sh migrate:generate MigrationName  # Generate migration
./run.sh seed             # Seed database
```

## 🚀 Production Deployment

### Environment Setup

1. **Configure Production Environment**
   ```bash
   # Set NODE_ENV
   NODE_ENV=production
   
   # Use production database
   DB_HOST=your_production_db_host
   DB_SSL=true
   
   # Set secure JWT secrets
   JWT_SECRET=your_secure_jwt_secret
   JWT_REFRESH_SECRET=your_secure_refresh_secret
   ```

2. **Deploy with Docker**
   ```bash
   # Build production image
   docker build -t esheva-api .
   
   # Run with docker-compose
   docker-compose up -d
   ```

3. **Run Migrations**
   ```bash
   # In production environment
   npm run migration:run
   ```

### Production Checklist
- [ ] Set strong JWT secrets
- [ ] Configure SSL for database
- [ ] Set up proper CORS origins
- [ ] Configure OAuth callback URLs
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy

## 🗄️ Database Management

### Migrations

```bash
# Generate migration from entity changes
npm run migration:generate src/migrations/YourMigrationName

# Create empty migration
npm run migration:create src/migrations/YourMigrationName

# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Show migration status
npm run migration:show
```

### Database Schema

The API uses PostgreSQL with the following main entities:
- **Users**: Individual and shop accounts
- **Posts**: Product listings
- **Pictures**: Product images

## 🧪 Testing

### Running Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov

# Watch mode
npm run test:watch
```

### API Testing

Use the interactive Swagger documentation at `/api/docs` or tools like:
- **Postman**: Import the OpenAPI specification
- **cURL**: Command-line testing
- **Insomnia**: REST client

### Example API Test

```bash
# Register individual account
curl -X POST "http://localhost:8090/api/auth/signup" \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "accountType": "INDIVIDUAL",
    "firstName": "John",
    "lastName": "Doe",
    "phoneNumber": "+250788123456",
    "password": "password123"
  }'
```

## 📱 Mobile Integration

The API is optimized for mobile applications with:

- **Minimal Registration**: Only essential fields required
- **Fast Responses**: Optimized database queries
- **Image Optimization**: Automatic image resizing and compression
- **Offline Support**: Structured for offline-first mobile apps
- **Push Notifications**: Ready for notification integration

### Mobile SDKs
- **React Native**: Full compatibility
- **Flutter**: Dart HTTP client support
- **Native iOS/Android**: Standard HTTP/REST integration

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass (`npm run test`)
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to th*: [http://localhost:8090/api/docs](http://localhost:8090/api/docs)
- **Swagger Guide**: [SWAGGER_GUIDE.md](SWAGGER_GUIDE.md)
- **OAuth Setup**: [OAUTH_SETUP.md](OAUTH_SETUP.md)
- **Account Types**: [ACCOUNT_TYPES_GUIDE.md](ACCOUNT_TYPES_GUIDE.md)


---

<div align="center">

**Built with ❤️ for the marketplace community**

[Website](https://esheva.com) • [Documentation](http://localhost:8090/api/docs) • [GitHub](https://github.com/muhenge/esheva-api)

</div>e branch (`git push origin feature/amazing-feature`)
1. Open a Pull Request

### Code Standards

- **TypeScript**: Strict type checking enabled
- **ESLint**: Airbnb configuration with NestJS rules
- **Prettier**: Automatic code formatting
- **Conventional Commits**: Structured commit messages

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Documentation
- **API Docs*
To lint and fix code style issues:

```bash
npm run lint
```

To format code with Prettier:

```bash
npm run format
```
