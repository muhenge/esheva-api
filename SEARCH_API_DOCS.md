# Search & Filter API Documentation

## Overview

The Esheva API now supports **advanced search and filtering** for fashion products. Users can search by keyword and filter by multiple criteria including category, price range, size, color, and more.

## Endpoint

```
GET /api/posts/feed/search
```

## Query Parameters

### Search Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `q` | string | No | Keyword search (title, description, brand, category) | `dress` |
| `category` | string | No | Filter by category | `Clothing` |
| `brand` | string | No | Filter by brand name | `Zara` |
| `size` | enum | No | Filter by size | `M` |
| `color` | enum | No | Filter by color | `BLUE` |
| `location` | string | No | Filter by location | `Kigali` |
| `styleTags` | string[] | No | Filter by style tags (comma-separated) | `casual,summer` |

### Price Range

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `minPrice` | number | No | Minimum price | `10000` |
| `maxPrice` | number | No | Maximum price | `100000` |

### Pagination

| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `page` | number | No | 1 | - | Page number |
| `limit` | number | No | 20 | 50 | Items per page |

## Enum Values

### Size
```
XS, S, M, L, XL, XXL, ONE_SIZE
```

### Color
```
BLACK, WHITE, RED, BLUE, GREEN, YELLOW, ORANGE, PURPLE, PINK, BROWN, GRAY, BEIGE, NAVY, GOLD, SILVER, MULTICOLOR, OTHER
```

### Category (Examples)
```
Clothing, Shoes, Accessories, Bags, Jewelry, Other
```

## Request Examples

### 1. Simple Keyword Search
```bash
GET /api/posts/feed/search?q=dress
```

Searches for "dress" in title, description, brand, and category.

### 2. Filter by Category and Price Range
```bash
GET /api/posts/feed/search?category=Clothing&minPrice=20000&maxPrice=80000
```

Returns clothing items between 20,000 and 80,000 RWF.

### 3. Filter by Size and Color
```bash
GET /api/posts/feed/search?size=M&color=BLUE
```

Returns all medium-sized blue items.

### 4. Advanced Multi-Filter
```bash
GET /api/posts/feed/search?q=Zara&category=Clothing&size=L&minPrice=30000&maxPrice=100000&styleTags=casual
```

Combines multiple filters for precise results.

### 5. Search by Brand with Pagination
```bash
GET /api/posts/feed/search?brand=Nike&page=1&limit=50
```

Returns 50 Nike products on page 1.

## Response Format

```json
{
  "data": [
    {
      "id": "uuid-string",
      "title": "Summer Floral Dress",
      "description": "Beautiful summer dress...",
      "price": 45000,
      "category": "Clothing",
      "brand": "Zara",
      "size": "M",
      "color": "BLUE",
      "condition": "NEW",
      "location": "Kigali",
      "fabric": "100% Cotton",
      "styleTags": ["casual", "summer"],
      "pictures": [
        {
          "id": "uuid",
          "url": "/uploads/abc123.jpg"
        }
      ],
      "author": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe"
      },
      "createdAt": "2026-02-26T10:00:00.000Z"
    }
  ],
  "total": 150,
  "page": 1,
  "lastPage": 8
}
```

## Implementation Details

### Backend Files Modified

1. **`src/post/dto/search-products.dto.ts`** (NEW)
   - Search and filter validation DTO
   - Handles type transformation for query parameters

2. **`src/post/post.service.ts`**
   - `searchAvailableProducts()` method updated
   - Supports all filter criteria
   - Uses TypeORM query builder for efficient queries

3. **`src/post/post.controller.ts`**
   - Updated `/posts/feed/search` endpoint
   - Enhanced Swagger documentation
   - Accepts `SearchProductsDto` for filters

### Search Logic

The search queries across multiple fields:
- **Title**: Product name
- **Description**: Product details
- **Brand**: Brand name
- **Category**: Product category

Filters are applied with AND logic (all specified filters must match).

### Performance

- Maximum 50 items per page (enforced server-side)
- Pagination uses skip/take for efficient database queries
- Only returns AVAILABLE products from active, non-blocked sellers
- Includes product images and author information

## Frontend Integration

### JavaScript/React Example

```javascript
async function searchProducts(filters) {
  const params = new URLSearchParams();
  
  if (filters.q) params.append('q', filters.q);
  if (filters.category) params.append('category', filters.category);
  if (filters.brand) params.append('brand', filters.brand);
  if (filters.size) params.append('size', filters.size);
  if (filters.color) params.append('color', filters.color);
  if (filters.minPrice) params.append('minPrice', filters.minPrice);
  if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
  if (filters.styleTags) params.append('styleTags', filters.styleTags.join(','));
  if (filters.page) params.append('page', filters.page);
  if (filters.limit) params.append('limit', filters.limit);
  
  const response = await fetch(`/api/posts/feed/search?${params}`);
  const data = await response.json();
  
  return data;
}

// Usage
const results = await searchProducts({
  q: 'dress',
  category: 'Clothing',
  minPrice: 20000,
  maxPrice: 80000,
  page: 1,
  limit: 20
});
```

### Mobile (Kotlin/Android) Example

```kotlin
suspend fun searchProducts(
    query: String? = null,
    category: String? = null,
    brand: String? = null,
    size: String? = null,
    color: String? = null,
    minPrice: Int? = null,
    maxPrice: Int? = null,
    styleTags: List<String>? = null,
    page: Int = 1,
    limit: Int = 20
): SearchResponse {
    val params = buildString {
        query?.let { append("&q=$it") }
        category?.let { append("&category=$it") }
        brand?.let { append("&brand=$it") }
        size?.let { append("&size=$it") }
        color?.let { append("&color=$it") }
        minPrice?.let { append("&minPrice=$it") }
        maxPrice?.let { append("&maxPrice=$it") }
        styleTags?.let { append("&styleTags=${it.joinToString(",")}") }
        append("&page=$page&limit=$limit")
    }
    
    val response = apiService.get("posts/feed/search?$params")
    return gson.fromJson(response, SearchResponse::class.java)
}
```

## Testing with Postman

1. Import the updated Postman collection: `esheva-api.postman_collection.json`
2. Use the pre-configured search requests:
   - **Search Products - Advanced** (all filters)
   - **Search Products - By Keyword** (simple search)
   - **Search Products - By Price Range** (price filter)
   - **Search Products - By Category & Size** (category/size filter)

## Notes

- All filters are **optional** - use any combination
- Empty results return `data: []` with `total: 0`
- Search is **case-insensitive**
- Partial matches are supported (e.g., "dre" matches "dress")
- Style tags support multiple values (OR logic)
- Only **AVAILABLE** products are returned
- Products from inactive/blocked/deleted sellers are excluded
