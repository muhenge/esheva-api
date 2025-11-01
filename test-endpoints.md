# New Authentication Endpoints

## 1. Change Password
**Endpoint:** `PUT /auth/change-password`
**Headers:** `Authorization: Bearer <token>` or Cookie with JWT
**Body:**
```json
{
  "currentPassword": "oldpassword123",
  "newPassword": "newpassword123"
}
```

## 2. Forgot Password (Request Reset Code)
**Endpoint:** `POST /auth/forgot-password`
**Body:**
```json
{
  "phoneNumber": "+250788123456"
}
```

## 3. Reset Password (Using Reset Code)
**Endpoint:** `POST /auth/reset-password`
**Body:**
```json
{
  "phoneNumber": "+250788123456",
  "resetCode": "123456",
  "newPassword": "newpassword123"
}
```

## 4. Delete Account
**Endpoint:** `DELETE /users/delete-account`
**Headers:** `Authorization: Bearer <token>` or Cookie with JWT
**Body:**
```json
{
  "password": "currentpassword123"
}
```

## Notes:
- Reset codes expire after 15 minutes
- Reset codes are 6-digit numbers
- Account deletion is soft delete (sets isDeleted=true, isActive=false)
- All endpoints return appropriate error messages for validation failures
- Change password and delete account require authentication
- Reset code is currently logged to console (implement SMS service for production)
