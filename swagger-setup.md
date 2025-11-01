# Swagger API Documentation Setup

## Overview
Swagger has been successfully configured for your Esheva API. The documentation provides interactive API testing and comprehensive endpoint information.

## Access Swagger UI
Once your application is running, you can access the Swagger documentation at:
```
http://localhost:8090/api/docs
```

## Authentication in Swagger

### 1. API Key Authentication
All endpoints require an API key in the header:
- **Header Name**: `x-api-key`
- **Value**: Your API key from the `.env` file

### 2. JWT Authentication (for protected endpoints)
For endpoints that require user authentication, you can use either:

#### Bearer Token:
1. Click the "Authorize" button in Swagger UI
2. In the "JWT-auth" section, enter: `Bearer <your-jwt-token>`

#### Cookie Authentication:
- JWT tokens are automatically set as cookies after login
- No additional setup needed if using the same browser

## API Endpoints Overview

### Authentication (`/auth`)
- `POST /auth/signup` - Register a new user
- `POST /auth/signin` - Login user (sets JWT cookie)
- `DELETE /auth/logout` - Logout user
- `PUT /auth/change-password` - Change password (requires auth)
- `POST /auth/forgot-password` - Request password reset code
- `POST /auth/reset-password` - Reset password with code

### Users (`/users`)
- `POST /users/register` - Alternative registration endpoint
- `GET /users/profile/:id` - Get user profile with posts (requires auth)
- `DELETE /users/delete-account` - Delete account (requires auth)

### Posts (`/posts`)
- `POST /posts` - Create new post with image upload (requires auth)
- `GET /posts/feed` - Get available products (paginated)
- `GET /posts/feed/search` - Search products
- `GET /posts/:id` - Get specific post
- `PATCH /posts/:id/status` - Update post status (requires auth)
- `DELETE /posts/:id` - Delete post (requires auth)

## Features Included

### 1. Comprehensive Documentation
- All endpoints documented with descriptions
- Request/response examples
- Parameter descriptions
- Error response codes

### 2. Interactive Testing
- Test endpoints directly from Swagger UI
- File upload support for post creation
- Authentication integration

### 3. Schema Validation
- Request body validation
- Response schema documentation
- Type definitions for all DTOs

### 4. Security Documentation
- Multiple authentication methods
- Clear security requirements per endpoint

## Usage Tips

1. **Start with Authentication**: Use the signup/signin endpoints first
2. **Set API Key**: Always include the API key in requests
3. **Use Authorization**: Click "Authorize" for protected endpoints
4. **Test File Upload**: Use the posts endpoint to test image uploads
5. **Pagination**: Most list endpoints support page and limit parameters

## Example Workflow

1. Set API key in Swagger authorization
2. Register a new user (`POST /auth/signup`)
3. Login (`POST /auth/signin`)
4. Create a post with images (`POST /posts`)
5. View available products (`GET /posts/feed`)
6. Search for products (`GET /posts/feed/search`)

The Swagger documentation is now fully integrated and ready to use!
