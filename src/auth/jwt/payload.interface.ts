/**
 * Interface representing the JWT payload structure
 */
export interface JwtPayload {
  /** Subject - typically the user ID */
  sub: string;
  /** User's phone number */
  phoneNumber: string;
  /** User's first name */
  firstName: string;
  /** JWT ID - unique identifier for the token */
  jti: string;
}
