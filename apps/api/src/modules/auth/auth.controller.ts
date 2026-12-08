import { All, Controller, Inject, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';

@Controller('/auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @All('*path')
  async handle(@Req() request: Request, @Res() response: Response) {
    const protocol = request.protocol;
    const url = new URL(
      request.originalUrl,
      `${protocol}://${request.get('host')}`,
    );
    const headers = new Headers();
    for (const [name, value] of Object.entries(request.headers)) {
      if (Array.isArray(value)) {
        headers.append(name, value.join(', '));
      } else if (value !== undefined) {
        headers.set(name, value);
      }
    }

    const body =
      request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : request;
    const webResponse = await this.auth.handler(
      new Request(url, {
        method: request.method,
        headers,
        body,
        duplex: body === undefined ? undefined : 'half',
      } as RequestInit),
    );

    response.status(webResponse.status);
    webResponse.headers.forEach((value, name) => response.append(name, value));
    response.send(Buffer.from(await webResponse.arrayBuffer()));
  }
}
