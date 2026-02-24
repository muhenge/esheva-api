# Login Troubleshooting Guide

## Common Login Issues and Solutions

### Issue: "Invalid credentials" error during login

This error occurs when the phone number or password doesn't match what's stored in the database.

## ✅ **Solution: Use the Correct Phone Number**

### For Individual Accounts
Use the **personal phone number** provided during registration:

```json
{
  "phoneNumber": "+250788123456",  // Personal phone from registration
  "password": "password123"
}
```

### For Shop Accounts
Use the **shop/business phone number** provided during registration:

```json
{
  "phoneNumber": "+250788654321",  // Shop phone from registration
  "password": "shoppassword123"
}
```

## 🔍 **How to Check What Phone Number Was Used**

### Method 1: Check Registration Response
When you registered, the response showed which phone number was stored:

**Individual Account Response:**
```json
{
  "message": "Individual account created successfully.",
  "user": {
    "phoneNumber": "+250788123456"  // Use this for login
  }
}
```

**Shop Account Response:**
```json
{
  "message": "Shop account created successfully.",
  "user": {
    "shopPhone": "+250788654321"  // Use this for login
  }
}
```

### Method 2: Database Query (for developers)
```sql
-- Check individual accounts
SELECT phoneNumber, firstName, lastName FROM users 
WHERE accountType = 'INDIVIDUAL' AND phoneNumber LIKE '%788123456%';

-- Check shop accounts  
SELECT shopPhone, shopName FROM users 
WHERE accountType = 'SHOP' AND shopPhone LIKE '%788654321%';
```

## 🛠️ **Testing Login**

### Step 1: Register a Test Account
```bash
curl -X POST "http://localhost:8090/api/auth/signup" \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "accountType": "SHOP",
    "shopName": "Test Shop",
    "shopPhone": "+250788999888",
    "password": "test123"
  }'
```

### Step 2: Login with the Same Phone
```bash
curl -X POST "http://localhost:8090/api/auth/signin" \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "phoneNumber": "+250788999888",
    "password": "test123"
  }'
```

## 🚨 **Common Mistakes**

### ❌ Wrong Phone Number
```json
// Registration (Shop)
{
  "accountType": "SHOP",
  "shopPhone": "+250788123456"  // Shop phone
}

// Login (Wrong - using different number)
{
  "phoneNumber": "+250788654321",  // Different number!
  "password": "password123"
}
```

### ✅ Correct Phone Number
```json
// Registration (Shop)
{
  "accountType": "SHOP", 
  "shopPhone": "+250788123456"  // Shop phone
}

// Login (Correct - using same number)
{
  "phoneNumber": "+250788123456",  // Same number!
  "password": "password123"
}
```

## 🔧 **Debug Steps**

### 1. Verify Account Exists
Check if the account was actually created by looking at the registration response.

### 2. Check Phone Number Format
Ensure the phone number format is exactly the same:
- Include country code: `+250788123456`
- No spaces or special characters
- Same format used in registration

### 3. Verify Password
- Passwords are case-sensitive
- Must be at least 6 characters
- Use the exact password from registration

### 4. Check Account Type
- **Individual**: Uses `phoneNumber` field
- **Shop**: Uses `shopPhone` field
- Both can login with the same endpoint using their respective phone numbers

## 📱 **Mobile App Integration**

### Store Registration Response
```javascript
// After successful registration
const registrationResponse = await registerUser(userData);

// Store the phone number for login
const loginPhone = userData.accountType === 'SHOP' 
  ? userData.shopPhone 
  : userData.phoneNumber;

// Save for login
localStorage.setItem('loginPhone', loginPhone);
```

### Use Stored Phone for Login
```javascript
// During login
const loginPhone = localStorage.getItem('loginPhone');
const loginData = {
  phoneNumber: loginPhone,
  password: userEnteredPassword
};
```

## 🆘 **Still Having Issues?**

If you're still getting "Invalid credentials":

1. **Double-check the registration was successful**
2. **Verify you're using the correct API key**
3. **Check the database directly** (for developers)
4. **Try registering a new test account**
5. **Check server logs** for detailed error messages

### Contact Support
- **GitHub Issues**: [Report a bug](https://github.com/muhenge/esheva-api/issues)
- **Email**: support@esheva.com
- **Documentation**: [API Docs](http://localhost:8090/api/docs)