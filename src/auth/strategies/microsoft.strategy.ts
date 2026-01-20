import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-microsoft';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MicrosoftStrategy extends PassportStrategy(Strategy, 'microsoft') {
  constructor(private configService: ConfigService) {
    const clientID = configService.get('MICROSOFT_CLIENT_ID');
    const clientSecret = configService.get('MICROSOFT_CLIENT_SECRET');
    const callbackURL = configService.get('MICROSOFT_CALLBACK_URL');

    // Only initialize if OAuth credentials are provided
    if (!clientID || !clientSecret || !callbackURL) {
      console.warn('Microsoft OAuth credentials not configured. Microsoft authentication will be disabled.');
      return;
    }

    super({
      clientID,
      clientSecret,
      callbackURL,
      scope: ['user.read'],
      tenant: 'common',
    });
  }

  validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: any,
  ): any {
    const { name, emails, id } = profile;
    const user = {
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      profileImage: null,
      oauthProvider: 'microsoft',
      oauthId: id,
    };
    done(null, user);
  }
}
