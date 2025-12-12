import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-microsoft';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MicrosoftStrategy extends PassportStrategy(Strategy, 'microsoft') {
  constructor(private configService: ConfigService) {
    super({
      clientID: configService.get('MICROSOFT_CLIENT_ID') || '',
      clientSecret: configService.get('MICROSOFT_CLIENT_SECRET') || '',
      callbackURL: configService.get('MICROSOFT_CALLBACK_URL') || '',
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
