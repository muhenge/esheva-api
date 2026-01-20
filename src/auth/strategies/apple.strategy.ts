import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-apple';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppleStrategy extends PassportStrategy(Strategy, 'apple') {
  constructor(private configService: ConfigService) {
    const clientID = configService.get('APPLE_CLIENT_ID');
    const teamID = configService.get('APPLE_TEAM_ID');
    const keyID = configService.get('APPLE_KEY_ID');
    const privateKeyLocation = configService.get('APPLE_PRIVATE_KEY_LOCATION');
    const callbackURL = configService.get('APPLE_CALLBACK_URL');

    // Only initialize if OAuth credentials are provided
    if (!clientID || !teamID || !keyID || !privateKeyLocation || !callbackURL) {
      console.warn('Apple OAuth credentials not configured. Apple authentication will be disabled.');
      return;
    }

    super({
      clientID,
      teamID,
      keyID,
      privateKeyLocation,
      callbackURL,
      scope: ['name', 'email'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    idToken: any,
    profile: any,
    done: any,
  ): Promise<any> {
    const { email, sub } = idToken;
    const user = {
      email: email,
      firstName: profile?.name?.firstName || 'Apple',
      lastName: profile?.name?.lastName || 'User',
      profileImage: null,
      oauthProvider: 'apple',
      oauthId: sub,
    };
    done(null, user);
  }
}
